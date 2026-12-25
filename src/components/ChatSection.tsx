/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { fetchWithTimeout } from '../utils/apiTimeout';
import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Send, 
  BookOpen, 
  FileText, 
  Sparkles, 
  FileEdit, 
  ArrowRight,
  Bookmark,
  Loader2
} from 'lucide-react';
import { Message, StudyMaterial, StudyNote } from '../types';

interface ChatSectionProps {
  userId: string;
  materials: StudyMaterial[];
  messages: Message[];
  onSendMessage: (text: string) => void;
  onSaveStudyNote: (note: StudyNote) => Promise<void>;
  isAiAnswering: boolean;
}

/** Present model replies as readable conversation text, even if a model returns Markdown markers. */
function formatAssistantReply(value: string): string {
  return String(value || "")
    .replace(/```[a-zA-Z0-9_-]*\n?/g, "")
    .replace(/```/g, "")
    .replace(/&nbsp;|&#160;|&#xA0;/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => { const code = parseInt(hex, 16); return code <= 0x10ffff ? String.fromCodePoint(code) : ""; })
    .replace(/&#(\d+);/g, (_, decimal: string) => { const code = parseInt(decimal, 10); return code <= 0x10ffff ? String.fromCodePoint(code) : ""; })
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/<\/?(?:p|div|span|br|strong|em|b|i|ul|ol|li|h[1-6])\b[^>]*>/gi, "")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/gs, "$1")
    .replace(/__(.*?)__/gs, "$1")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/^\s*(\d+)\.\s+/gm, "$1. ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function ChatSection({ 
  userId,
  materials, 
  messages, 
  onSendMessage,
  onSaveStudyNote,
  isAiAnswering
}: ChatSectionProps) {
  const [inputText, setInputText] = useState<string>('');
  const [activeCreatorMessage, setActiveCreatorMessage] = useState<Message | null>(null);
  const [noteModePickerId, setNoteModePickerId] = useState<string | null>(null);
  const [compilingNoteId, setCompilingNoteId] = useState<string | null>(null);
  const [savingStudyNote, setSavingStudyNote] = useState(false);
  const [saveNoteError, setSaveNoteError] = useState<string | null>(null);
  const [selectedNoteFormat, setSelectedNoteFormat] = useState<'flashcards' | 'exam'>('exam');
  const [generatedFlashcards, setGeneratedFlashcards] = useState<{title:string;symbol:string;coreIdea:string;memoryHook:string;example:string}[]>([]);

  const handleCreateStudyNoteDirect = async (msg: Message, noteMode: "focused" | "topic" | "whole" = "focused") => {
    if (import.meta.env.DEV) {
      console.log("[DIAGNOSTIC] Create Study Notes clicked ✓");
    }
    if (compilingNoteId) {
      if (import.meta.env.DEV) {
        console.log("[DIAGNOSTIC] Create Study Notes clicked ✗ (Already compiling)");
      }
      return;
    }
    setCompilingNoteId(msg.id);

    // Verify if source answer exists
    if (import.meta.env.DEV) {
      if (!msg || !msg.text) {
        console.error("[DIAGNOSTIC] Source answer received ✗ (Message text is missing/empty)");
      } else {
        console.log("[DIAGNOSTIC] Source answer received ✓ (Message content length: " + msg.text.length + " characters)");
      }
    }

    try {
      // Find matching question
      const msgIndex = messages.findIndex(m => m.id === msg.id);
      let questionText = "Study Topic Review";
      if (msgIndex > 0) {
        for (let i = msgIndex - 1; i >= 0; i--) {
          if (messages[i].sender === 'user') {
            questionText = messages[i].text;
            break;
          }
        }
      }

      if (import.meta.env.DEV) {
        console.log("[DIAGNOSTIC] Study-note generation started ✓ (Querying backend compile API /api/notes/generate)");
      }
      const res = await fetchWithTimeout("/api/notes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: questionText,
          answer: msg.text,
          sources: msg.sources || [],
          noteMode,
          noteFormat: selectedNoteFormat,
          detailLevel: selectedNoteFormat === 'exam' ? 'detailed' : 'balanced',
          userId: userId
        })
      }, 60000);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const errMsg = errData.error || `HTTP ${res.status} ${res.statusText}`;
        if (import.meta.env.DEV) {
          console.error("[DIAGNOSTIC] Study-note generation completed ✗ (API returned error: " + errMsg + ")");
        }
        throw new Error(errMsg);
      }

      const data = await res.json();
      if (import.meta.env.DEV) {
        console.log("[DIAGNOSTIC] Study-note generation completed ✓ (API succeeded)");
      }

      if (data.success && data.note) {
        const note = data.note;
        
        // Verify generated note contains actual content
        if (import.meta.env.DEV) {
          const hasContent = note.title && note.summary;
          if (hasContent) {
            console.log("[DIAGNOSTIC] Generated note contains actual content ✓ (Summary length: " + note.summary.length + ")");
          } else {
            console.warn("[DIAGNOSTIC] Generated note contains actual content ✗ (Generated fields are missing or empty)");
          }
        }

        setNoteTitle(note.title || `Study Notes: ${questionText}`);
        setSelectedNoteFormat(note.noteFormat === "flashcards" ? "flashcards" : "exam");
        setGeneratedFlashcards(Array.isArray(note.flashcards) ? note.flashcards : []);
        setNoteSummary(note.summary || "");
        setNoteSections(Array.isArray(note.sections) ? note.sections : []);
        setNoteCentralIdea(note.centralIdea || note.summary || "");
        setNoteLearningFlow(Array.isArray(note.learningFlow) ? note.learningFlow : []);
        setNoteConceptMap(note.conceptMap && Array.isArray(note.conceptMap.nodes) ? note.conceptMap : { nodes: [] });
        setNoteSourceTitle(note.sourceTitle || msg.sources?.[0]?.title || "");
        setNoteConcepts(Array.isArray(note.keyConcepts) ? note.keyConcepts.join(", ") : "");
        setNoteDefinitions(Array.isArray(note.definitions) ? note.definitions.map((d: any) => `${d.term}: ${d.definition}`).join("\n") : "");
        setNoteMechanisms(Array.isArray(note.mechanisms) ? note.mechanisms.join("\n") : "");
        setNoteExamPoints(Array.isArray(note.examPoints) ? note.examPoints.join("\n") : "");
        setNoteMemoryCues(Array.isArray(note.memoryCues) ? note.memoryCues.join("\n") : "");
        setNoteVivaQuestions(Array.isArray(note.vivaQuestions) ? note.vivaQuestions.join("\n") : "");
        
        // Open the Save to Study Notes popup!
        setNoteModePickerId(null);
        setActiveCreatorMessage(msg);
        if (import.meta.env.DEV) {
          console.log("[DIAGNOSTIC] Save dialog opened ✓ (Active creator state is set to show UI modal)");
        }
      } else {
        if (import.meta.env.DEV) {
          console.error("[DIAGNOSTIC] Generated note contains actual content ✗ (Response data format was invalid or lacked note fields)");
        }
      }
    } catch (err: any) {
      if (import.meta.env.DEV) {
        console.error("[DIAGNOSTIC] Study-note generation started ✗ (Exception occurred: " + err.message + ")");
        console.error(err);
      }
      alert(err.message || "Could not compile study card automatically.");
    } finally {
      setCompilingNoteId(null);
    }
  };

  // Note creator state
  const [noteTitle, setNoteTitle] = useState<string>('');
  const [noteSummary, setNoteSummary] = useState<string>('');
  const [noteSections, setNoteSections] = useState<{heading:string;content:string;keyPoints:string[]}[]>([]);
  const [noteCentralIdea, setNoteCentralIdea] = useState<string>('');
  const [noteLearningFlow, setNoteLearningFlow] = useState<string[]>([]);
  const [noteConceptMap, setNoteConceptMap] = useState<{ nodes: { name: string; role: string; explanation: string; connection: string }[] }>({ nodes: [] });
  const [noteSourceTitle, setNoteSourceTitle] = useState<string>('');
  const [noteConcepts, setNoteConcepts] = useState<string>('');
  const [noteDefinitions, setNoteDefinitions] = useState<string>('');
  const [noteMechanisms, setNoteMechanisms] = useState<string>('');
  const [noteExamPoints, setNoteExamPoints] = useState<string>('');
  const [noteMemoryCues, setNoteMemoryCues] = useState<string>('');
  const [noteVivaQuestions, setNoteVivaQuestions] = useState<string>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    "Explain this concept simply",
    "Give me exam-ready notes",
    "What are the key points here?",
    "Test my understanding"
  ];

  const handleSuggestionClick = (suggestion: string) => {
    let textToSend = suggestion;
    if (materials.length > 0) {
      textToSend = `${suggestion} based on "${materials[materials.length - 1].name}"`;
    } else {
      textToSend = `${suggestion} (Please ask me to upload notes)`;
    }
    onSendMessage(textToSend);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Open note creator wizard
  const handleOpenCreator = (msg: Message) => {
    setActiveCreatorMessage(msg);
    setNoteTitle(materials.length > 0 ? `Study Notes: ${materials[materials.length - 1].name}` : "Study Notes: Cellular Metabolism");
    setNoteSummary('');
    setNoteCentralIdea('');
    setNoteLearningFlow([]);
    setNoteConceptMap({ nodes: [] });
    setNoteSourceTitle(materials[materials.length - 1]?.name || '');
    setNoteConcepts('');
    setNoteDefinitions('');
    setNoteMechanisms('');
    setNoteExamPoints('');
    setNoteMemoryCues('');
    setNoteVivaQuestions('');
  };

  // Populate model draft to showcase visual layout of notes before saving
  const handlePopulateModelDraft = () => {
    setNoteTitle("Study Notes: Cellular Respiration");
    setNoteSummary("Cellular respiration is the metabolic process by which cells convert biochemical energy from nutrients into adenosine triphosphate (ATP), releasing waste products.");
    setNoteConcepts("Glycolysis, Krebs Cycle, Electron Transport Chain (ETC)");
    setNoteDefinitions("ATP: Adenosine Triphosphate, energy currency of cell.\nOxidative Phosphorylation: Synthesis of ATP driven by proton gradient.");
    setNoteMechanisms("Protons are pumped across the inner mitochondrial membrane into the intermembrane space, building a high concentration gradient. Protons flow back through ATP Synthase, driving the phosphorylation of ADP.");
    setNoteExamPoints("1. Glycolysis occurs in cytosol; yields 2 net ATP.\n2. Krebs cycle occurs in mitochondrial matrix; yields 2 ATP.\n3. ETC yields ~32 ATP; oxygen is final electron acceptor.");
    setNoteMemoryCues("ETC = Energy Transfer Chain (Requires Oxygen to keep the chain flowing).");
    setNoteVivaQuestions("Explain how cellular respiration stops in the absence of oxygen.");
  };

  // Save compiled note to Notes library
  const handleSaveNoteToLibrary = async () => {
    if (!noteTitle.trim() || savingStudyNote) return;
    setSavingStudyNote(true);
    setSaveNoteError(null);

    const newNote: StudyNote = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      userId: userId,
      title: noteTitle.trim(),
      summary: noteSummary.trim() || "No summary provided.",
      sections: noteSections,
      centralIdea: noteCentralIdea.trim() || noteSummary.trim(),
      learningFlow: noteLearningFlow,
      conceptMap: noteConceptMap,
      keyConcepts: noteConcepts.trim() ? noteConcepts.split(',').map(s => s.trim()) : [],
      definitions: noteDefinitions.trim() ? noteDefinitions.split('\n').map(line => {
        const parts = line.split(':');
        return {
          term: parts[0]?.trim() || "Term",
          definition: parts[1]?.trim() || "Definition"
        };
      }) : [],
      mechanisms: noteMechanisms.trim() ? [noteMechanisms.trim()] : [],
      examPoints: noteExamPoints.trim() ? noteExamPoints.split('\n').map(s => s.trim()) : [],
      memoryCues: noteMemoryCues.trim() ? [noteMemoryCues.trim()] : [],
      vivaQuestions: noteVivaQuestions.trim() ? [noteVivaQuestions.trim()] : [],
      sourceTitle: noteSourceTitle || (materials.length > 0 ? materials[materials.length - 1].name : "General Knowledge"),
      createdAt: new Date(),
      isFavorite: false,
      noteFormat: selectedNoteFormat,
      detailLevel: selectedNoteFormat === 'exam' ? 'detailed' : 'balanced',
      flashcards: generatedFlashcards
    };

    if (import.meta.env.DEV) {
      console.log("[DIAGNOSTIC] Save dialog clicked. Initiating onSaveStudyNote call...");
    }
    try {
      await onSaveStudyNote(newNote);
      setActiveCreatorMessage(null);
    } catch (error) {
      setSaveNoteError(error instanceof Error ? error.message : 'The note could not be saved. Please try again.');
    } finally {
      setSavingStudyNote(false);
    }
  };

  if (activeCreatorMessage) {
    return (
      <section className="w-full h-full min-h-0 flex flex-col bg-white text-left">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-sky-100 bg-white px-4 py-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-sky-600">New study note</p>
            <p className="mt-1 text-[11px] text-slate-500">Review and save your generated study material.</p>
          </div>
          <button type="button" onClick={() => setActiveCreatorMessage(null)} className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Cancel</button>
        </header>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="mx-auto max-w-2xl space-y-4">{saveNoteError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{saveNoteError}</div>}
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Note title</span><input value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Central idea</span><textarea value={noteCentralIdea} onChange={e=>setNoteCentralIdea(e.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Summary</span><textarea value={noteSummary} onChange={e=>setNoteSummary(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed" /></label>
            {selectedNoteFormat === 'exam' && noteSections.length > 0 && <section className="space-y-3 rounded-2xl border border-sky-100 bg-sky-50/50 p-3"><p className="text-xs font-bold text-sky-700">Exam notes preview · {noteSections.length} sections</p>{noteSections.slice(0,3).map((section,index)=><div key={index} className="rounded-xl border border-sky-100 bg-white p-3"><p className="text-sm font-extrabold text-slate-800">{section.heading}</p><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">{section.content}</p></div>)}</section>}
            {selectedNoteFormat === 'flashcards' && generatedFlashcards.length > 0 && <section className="rounded-2xl border border-sky-100 bg-sky-50/60 p-3"><p className="text-xs font-bold text-sky-700">Memory deck preview · {generatedFlashcards.length} concept cards</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{generatedFlashcards.slice(0,4).map((card,index)=><div key={index} className="rounded-2xl border border-white bg-white p-3"><div className="flex items-center gap-2"><span className="text-2xl">{card.symbol || '✨'}</span><p className="text-sm font-extrabold text-slate-800">{card.title}</p></div><p className="mt-2 text-xs leading-5 text-slate-600">{card.coreIdea}</p>{card.memoryHook && <p className="mt-2 text-[11px] font-bold text-sky-700">💡 {card.memoryHook}</p>}</div>)}</div></section>}
            {noteConceptMap.nodes.length > 0 && <section className="space-y-3 rounded-2xl border border-sky-100 bg-sky-50/60 p-3"><div><p className="text-xs font-bold text-sky-700">Concept map · {noteConceptMap.nodes.length} connected concepts</p><p className="mt-1 text-[11px] text-slate-500">Generated from the uploaded document. Review the learning order and concept relationships.</p></div>
              {noteLearningFlow.length > 0 && <ol className="list-decimal space-y-1 pl-5 text-xs leading-5 text-slate-700">{noteLearningFlow.map((step,index)=><li key={index}>{step}</li>)}</ol>}
              <div className="space-y-2">{noteConceptMap.nodes.map((node,index)=><div key={index} className="rounded-xl border border-sky-100 bg-white p-3"><p className="text-sm font-bold text-slate-800">{index+1}. {node.name}</p>{node.role && <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-sky-600">{node.role}</p>}<p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-700">{node.explanation}</p>{node.connection && <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-5 text-slate-500"><strong>Connection:</strong> {node.connection}</p>}</div>)}</div>
            </section>}

            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Key concepts (one or comma-separated)</span><textarea value={noteConcepts} onChange={e=>setNoteConcepts(e.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Important definitions (Term: definition, one per line)</span><textarea value={noteDefinitions} onChange={e=>setNoteDefinitions(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Processes and mechanisms</span><textarea value={noteMechanisms} onChange={e=>setNoteMechanisms(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Exam-focused points (one per line)</span><textarea value={noteExamPoints} onChange={e=>setNoteExamPoints(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Memory cues</span><textarea value={noteMemoryCues} onChange={e=>setNoteMemoryCues(e.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-600">Possible viva questions</span><textarea value={noteVivaQuestions} onChange={e=>setNoteVivaQuestions(e.target.value)} rows={3} className="w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
          </div>
        </div>
        <footer className="border-t border-slate-100 bg-white p-4" style={{paddingBottom:"max(1rem, env(safe-area-inset-bottom))"}}>
          <div className="mx-auto flex max-w-2xl gap-3">
            <button type="button" onClick={()=>setActiveCreatorMessage(null)} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600">Discard</button>
            <button type="button" onClick={handleSaveNoteToLibrary} disabled={!noteTitle.trim() || savingStudyNote} className="flex-1 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-40">{savingStudyNote ? 'Saving…' : 'Save to Notes'}</button>
          </div>
        </footer>
      </section>
    );
  }

  return (
    <div id="chat-section-container" className="knowva-chat flex flex-col flex-1 h-full relative bg-gradient-to-b from-[#f7fbff] to-white text-left">
      
      {/* Top status bar */}
      <motion.div
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mx-3 mt-2 px-3 py-2.5 bg-gradient-to-br from-white via-sky-50 to-cyan-50 border border-sky-200/90 rounded-2xl text-[10px] text-slate-500 sticky top-0 z-10 shadow-[0_8px_20px_rgba(14,165,233,0.11)] font-sans relative overflow-hidden"
      >
        <div className="absolute -right-8 -top-8 w-20 h-20 rounded-full bg-sky-200/30 blur-xl pointer-events-none" />
        <div className="absolute -left-6 -bottom-8 w-16 h-16 rounded-full bg-cyan-200/25 blur-xl pointer-events-none" />
        <div className="relative flex items-center gap-1.5 font-bold">
          <span className={`w-2 h-2 rounded-full ${materials.length > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
          <span>
            {materials.length > 0 
              ? `${materials.length} active study source${materials.length > 1 ? 's' : ''}` 
              : "No study materials connected"}
          </span>
        </div>
      </motion.div>

      {/* Messages View Area */}
      <div className="knowva-chat-messages flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5">
        
        {/* EMPTY STATE */}
        {messages.length === 0 && (
          <div id="chat-empty-state" className="knowva-chat-empty max-w-md mx-auto py-8 px-3 text-center space-y-4">
            <motion.div
              initial={{ rotateX: -12, rotateY: 10, y: 4, scale: 0.94, opacity: 0 }}
              animate={{ rotateX: 0, rotateY: 0, y: 0, scale: 1, opacity: 1 }}
              whileHover={{ rotateX: -8, rotateY: 10, y: -3, scale: 1.06 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
              style={{ transformPerspective: 700 }}
              className="inline-flex p-3 bg-gradient-to-br from-sky-100 via-white to-cyan-100 text-sky-600 rounded-2xl border border-sky-200 shadow-[0_8px_18px_rgba(14,165,233,0.16)]"
            >
              <BookOpen className="h-5.5 w-5.5 drop-shadow-[0_3px_3px_rgba(14,165,233,0.22)]" />
            </motion.div>

            <div className="space-y-1">
              <h1 className="text-base font-bold text-slate-800 tracking-tight">
                Study smarter with your notes.
              </h1>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto leading-normal font-medium">
                Knowva uses your study materials to guide clear explanations and helpful study notes.
              </p>
            </div>

            {/* Suggestions list */}
            <div className="grid grid-cols-1 gap-2 text-left pt-2">
              {suggestions.map((sug, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestionClick(sug)}
                  className="p-3 bg-gradient-to-r from-sky-50 via-white to-cyan-50 hover:from-sky-100 hover:to-cyan-50 border border-sky-100 hover:border-sky-300 rounded-xl text-left text-xs font-bold text-slate-700 transition-all cursor-pointer flex justify-between items-center group shadow-[0_4px_12px_rgba(14,165,233,0.08)]"
                >
                  <span className="truncate pr-2">{sug}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-sky-500 shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MESSAGES RENDER */}
        {messages.length > 0 && (
          <div className="max-w-xl mx-auto space-y-5 font-sans">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[90%] rounded-2xl p-4 text-xs shadow-sm ${
                  msg.sender === 'user' 
                    ? 'bg-sky-500 text-white border-none' 
                    : msg.sender === 'system'
                    ? 'bg-slate-50 text-slate-500 border border-slate-100'
                    : 'bg-white text-slate-800 border border-slate-100/70'
                }`}>
                  
                  {/* Sender header */}
                  <div className="flex items-center gap-1.5 mb-2 text-[9px] font-bold uppercase tracking-wider">
                    <span className={msg.sender === 'user' ? 'text-sky-100' : 'text-sky-600'}>
                      {msg.sender === 'user' ? 'YOU' : 'KNOWVA AI'}
                    </span>
                    <span className={msg.sender === 'user' ? 'text-sky-200' : 'text-slate-300'}>&bull;</span>
                    <span className={msg.sender === 'user' ? 'text-sky-100' : 'text-slate-400'}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Body Text */}
                  <div className="knowva-assistant-reply whitespace-pre-wrap break-words">{msg.sender === 'assistant' ? formatAssistantReply(msg.text) : msg.text}</div>
                  
                  {/* Sources display & Action labels */}
                  {msg.sender === 'assistant' && (
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                      
                      {/* Quiet source reference: no misleading verification badge. */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                          <Bookmark className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                          <span className="truncate">{msg.sources[0].title}{msg.sources[0].page ? ` · page ${msg.sources[0].page}` : ""}</span>
                        </div>
                      )}
                      {/* Create Note Card */}
                      <div className="flex justify-end pt-1">
                        <div className="flex flex-col items-end gap-2">
                          <button
                            onClick={() => setNoteModePickerId(noteModePickerId === msg.id ? null : msg.id)}
                            disabled={compilingNoteId !== null}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-100/50 rounded-xl text-[10px] font-bold text-sky-600 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {compilingNoteId === msg.id ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin text-sky-500" />
                                <span>Creating concise notes...</span>
                              </>
                            ) : (
                              <>
                                <FileEdit className="h-3 w-3" />
                                <span>Create Study Notes</span>
                              </>
                            )}
                          </button>
                          {noteModePickerId === msg.id && compilingNoteId === null && (
                            <div className="w-full max-w-[280px] rounded-xl border border-sky-100 bg-white p-3 shadow-lg space-y-3">
                               <div><p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Choose study format</p>
                                 <select aria-label="Study format" value={selectedNoteFormat} onChange={e => setSelectedNoteFormat(e.target.value as 'flashcards' | 'exam')} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-semibold text-slate-700">
                                   <option value="flashcards">Playful Memory Deck</option><option value="exam">Detailed Exam Notes</option>
                                 </select>
                                 <p className="mt-1.5 px-1 text-[10px] leading-4 text-slate-500">{selectedNoteFormat === 'flashcards' ? 'Visual concept cards with memory hooks — not quiz questions.' : 'Complete, structured notes with explanations and examples.'}</p>
                               </div>
                               <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Choose source scope</p>
                              <button
                                type="button"
                                onClick={() => handleCreateStudyNoteDirect(msg, "focused")}
                                className="w-full rounded-lg p-2.5 text-left hover:bg-sky-50 transition-colors"
                              >
                                <span className="block text-xs font-bold text-slate-800">Notes from this question</span>
                                <span className="mt-0.5 block text-[10px] leading-4 text-slate-500">Create this format from the exact question and its relevant PDF evidence.</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCreateStudyNoteDirect(msg, "topic")}
                                className="w-full rounded-lg p-2.5 text-left hover:bg-sky-50 transition-colors"
                              >
                                <span className="block text-xs font-bold text-slate-800">Notes from the PDF topic</span>
                                <span className="mt-0.5 block text-[10px] leading-4 text-slate-500">Include the related PDF topic and its connected subtopics.</span>
                              </button>
                              <button type="button" onClick={() => handleCreateStudyNoteDirect(msg, "whole")} className="w-full rounded-lg p-2.5 text-left hover:bg-sky-50 transition-colors">
                                <span className="block text-xs font-bold text-slate-800">Notes from the whole PDF</span>
                                <span className="mt-0.5 block text-[10px] leading-4 text-slate-500">Create this format from the whole uploaded document.</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              </div>
            ))}

            {/* AI thinking state */}
            {isAiAnswering && (
              <div className="flex justify-start">
                <div className="max-w-[90%] rounded-2xl p-4 text-xs bg-white border border-slate-100/70 shadow-sm">
                  <div className="flex items-center gap-2 text-slate-500 font-bold">
                    <Loader2 className="h-3.5 w-3.5 text-sky-500 animate-spin" />
                    <span>Knowva is preparing your answer...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}

      </div>

      {/* Input query form at bottom */}
      <div className="p-3.5 bg-white border-t border-slate-100 pb-5 sticky bottom-0 z-10">
        <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
          <div className="relative flex items-center bg-slate-50 border border-slate-200 hover:border-sky-300 rounded-2xl transition-all focus-within:border-sky-500 focus-within:bg-white overflow-hidden pr-1.5 pl-3">
            <input 
              type="text"
              id="chat-text-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask questions about your study materials..."
              className="flex-1 py-3 text-xs text-slate-800 bg-transparent focus:outline-none min-w-0 placeholder-slate-400 font-semibold"
            />
            
            <motion.button
              type="submit"
              whileHover={{ y: -2, scale: 1.08, rotate: -3 }}
              whileTap={{ scale: 0.92, rotate: 2 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
              style={{ transformPerspective: 600 }}
              className="p-2 bg-gradient-to-br from-sky-500 via-blue-600 to-cyan-500 text-white rounded-xl flex items-center justify-center cursor-pointer shrink-0 shadow-[0_6px_14px_rgba(14,165,233,0.28)] border border-sky-400/60"
              title="Submit question"
            >
              <Send className="h-3 w-3 drop-shadow-[0_2px_2px_rgba(0,0,0,0.18)]" />
            </motion.button>
          </div>
          
          <p className="text-[9px] text-center text-slate-400 mt-2 font-semibold">
            {materials.length > 0 
              ? "Your study material is ready. Ask a question to explore any topic."
              : "Upload a PDF or paste notes to connect your questions to your course material."}
          </p>
        </form>
      </div>

    </div>
  );
}
