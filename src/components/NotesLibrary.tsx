import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, FileText, Search, Star, Trash2, Copy, Check, ListTree, ChevronRight, Network, X, Sparkles } from 'lucide-react';
import { StudyMaterial, StudyNote } from '../types';

interface Props {
  notes: StudyNote[];
  materials: StudyMaterial[];
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onGoToAsk: () => void;
}

const list = <T,>(value: T[] | undefined | null): T[] => Array.isArray(value) ? value : [];
const dateText = (value: Date | string) => {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? 'Saved note' : date.toLocaleDateString();
};

export default function NotesLibrary({ notes, materials, onDelete, onToggleFavorite, onGoToAsk }: Props) {
  const [search, setSearch] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [bigPictureOpen, setBigPictureOpen] = useState(false);
  const [selectedConceptIndex, setSelectedConceptIndex] = useState(0);
  const [revealedCards, setRevealedCards] = useState<Record<number, boolean>>({});
  const [activeFlashcard, setActiveFlashcard] = useState(0);
  const uniqueNotes = useMemo(() => Array.from(new Map(notes.map(note => [note.id, note])).values()), [notes]);
  const visibleNotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    return uniqueNotes.filter(note =>
      (!favoritesOnly || note.isFavorite) &&
      (!term || String(note.title || '').toLowerCase().includes(term) || String(note.summary || '').toLowerCase().includes(term))
    );
  }, [uniqueNotes, search, favoritesOnly]);
  const opened = uniqueNotes.find(note => note.id === openedId) || null;

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const noteText = (note: StudyNote) => [
    note.title,
    'CENTRAL IDEA',
    note.centralIdea || note.summary,
    'OVERVIEW',
    note.summary,
    ...list(note.sections).flatMap(section => [section.heading, section.content, ...list(section.keyPoints)]),
    'MEMORY DECK',
    ...list(note.flashcards).flatMap(card => [card.title || card.front, card.coreIdea || card.back, card.memoryHook, card.example]),
    'LEARNING FLOW',
    ...list(note.learningFlow).map((item, index) => `${index + 1}. ${item}`),
    'CONNECTED CONCEPTS',
    ...list(note.conceptMap?.nodes).map(node => `${node.name}\n${node.explanation}\n${node.connection || ''}`),
    'DEFINITIONS',
    ...list(note.definitions).map(item => `${item.term}: ${item.definition}`),
    'PROCESSES AND MECHANISMS',
    ...list(note.mechanisms),
    'EXAM POINTS',
    ...list(note.examPoints),
    'MEMORY CUES',
    ...list(note.memoryCues),
    'VIVA QUESTIONS',
    ...list(note.vivaQuestions),
    `Source: ${note.sourceTitle || 'Study material'}`
  ].filter(Boolean).join('\n\n');

  if (opened) {
    const hasConcepts = list(opened.conceptMap?.nodes).length > 0;
    const sections = [
      { id: 'note-overview', label: 'Overview' },
      ...list(opened.sections).map((section,index) => ({ id: `note-section-${index}`, label: section.heading })),
      ...(list(opened.learningFlow).length ? [{ id: 'note-flow', label: 'Learning flow' }] : []),
      ...(hasConcepts || list(opened.keyConcepts).length ? [{ id: 'note-concepts', label: 'Connected concepts' }] : []),
      ...(list(opened.definitions).length ? [{ id: 'note-definitions', label: 'Definitions' }] : []),
      ...(list(opened.mechanisms).some(Boolean) ? [{ id: 'note-mechanisms', label: 'Mechanisms' }] : []),
      ...(list(opened.examPoints).some(Boolean) ? [{ id: 'note-exam', label: 'Exam points' }] : []),
      ...(list(opened.memoryCues).some(Boolean) ? [{ id: 'note-memory', label: 'Memory cues' }] : []),
      ...(list(opened.vivaQuestions).some(Boolean) ? [{ id: 'note-viva', label: 'Viva questions' }] : [])
    ];

    return <main className="flex h-full min-h-0 w-full flex-col bg-[#f7faff] text-left" style={{ height: '100%', minHeight: 0 }}>
      <header className="z-20 flex shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white/95 px-3 py-3 shadow-sm backdrop-blur sm:px-6">
        <button type="button" onClick={() => setOpenedId(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50" aria-label="Back to notes"><ArrowLeft size={19}/></button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-600">Knowva · Study note</p>
          <h1 className="break-words text-base font-extrabold leading-snug text-slate-900 sm:text-lg">{opened.title}</h1>
        </div>
        <button type="button" onClick={() => void copyText(noteText(opened))} className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700" aria-label="Copy complete note">
          {copied ? <Check size={16} className="text-emerald-600"/> : <Copy size={16}/>}<span className="hidden sm:inline">{copied ? 'Copied' : 'Copy note'}</span>
        </button>
        <button type="button" onClick={() => onToggleFavorite(opened.id)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:bg-amber-50" aria-label="Toggle favorite"><Star size={18} className={opened.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}/></button>
      </header>

      <article className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-5 pb-12 sm:px-6 sm:py-7" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="mx-auto max-w-4xl space-y-5">
          {opened.noteFormat === 'flashcards' && list(opened.flashcards).length > 0 && <section className="knowva-memory-deck">
            <div className="knowva-memory-heading">
              <div>
                <p className="knowva-memory-kicker"><Sparkles size={13}/> KNOWVA PLAY DECK</p>
                <h2>Little cards. Big ideas.</h2>
                <p>Flip, explore and collect the concepts you learn.</p>
              </div>
              <div className="knowva-memory-count"><span>{String(activeFlashcard + 1).padStart(2,'0')}</span><i>/ {String(list(opened.flashcards).length).padStart(2,'0')}</i></div>
            </div>
            <div className="knowva-memory-progress" aria-label={`Card ${activeFlashcard + 1} of ${list(opened.flashcards).length}`}>
              <span style={{ width: `${((activeFlashcard + 1) / list(opened.flashcards).length) * 100}%` }}/>
            </div>
            {(() => {
              const card = list(opened.flashcards)[activeFlashcard];
              if (!card) return null;
              const isRevealed = !!revealedCards[activeFlashcard];
              const palettes = ['mint','tangerine','lilac','berry','ocean'];
              const palette = palettes[activeFlashcard % palettes.length];
              return <div className={`knowva-memory-card-wrap palette-${palette} ${isRevealed ? 'is-revealed' : ''}`}>
                <div className="knowva-memory-card-inner">
                  <div className="knowva-memory-face knowva-memory-front">
                    <div className="knowva-memory-card-top">
                      <span className="knowva-memory-stamp">KNOWVA <b>✳</b></span>
                      <span className="knowva-memory-number">CARD {String(activeFlashcard + 1).padStart(2,'0')}</span>
                    </div>
                    <div className="knowva-memory-art" aria-hidden="true">
                      <span className="knowva-memory-orbit orbit-one"/>
                      <span className="knowva-memory-orbit orbit-two"/>
                      <span className="knowva-memory-emoji">{card.symbol || ['🌈','🪴','🧬','💡','🪄'][activeFlashcard % 5]}</span>
                      <span className="knowva-memory-spark spark-one">✦</span>
                      <span className="knowva-memory-spark spark-two">✧</span>
                    </div>
                    <div className="knowva-memory-front-copy">
                      <span className="knowva-memory-overline">TODAY'S LITTLE DISCOVERY</span>
                      <h3>{card.title || card.front || 'A concept to remember'}</h3>
                      <p>What do you know about this? Take a guess before you flip.</p>
                    </div>
                    <button type="button" className="knowva-memory-flip-button" onClick={() => setRevealedCards(prev => ({...prev,[activeFlashcard]:true}))}>
                      <span>Flip to discover</span><span aria-hidden="true">↗</span>
                    </button>
                    <span className="knowva-memory-card-decoration" aria-hidden="true">✳</span>
                  </div>
                  <div className="knowva-memory-face knowva-memory-back">
                    <div className="knowva-memory-card-top">
                      <span className="knowva-memory-stamp">THE REVEAL <b>✦</b></span>
                      <span className="knowva-memory-number">NO. {String(activeFlashcard + 1).padStart(2,'0')}</span>
                    </div>
                    <div className="knowva-memory-back-copy">
                      <span className="knowva-memory-overline">HERE'S THE BIG IDEA</span>
                      <h3>{card.title || card.front || 'Remember this'}</h3>
                      <p className="knowva-memory-answer">{card.coreIdea || card.back || 'Review this concept in your study notes.'}</p>
                      {card.memoryHook && <div className="knowva-memory-tip"><span>🧠 MEMORY TRICK</span><p>{card.memoryHook}</p></div>}
                      {card.example && <div className="knowva-memory-example"><span>🔎 SEE IT IN ACTION</span><p>{card.example}</p></div>}
                    </div>
                    <div className="knowva-memory-back-actions">
                      <button type="button" onClick={() => setRevealedCards(prev => ({...prev,[activeFlashcard]:false}))}>↶ Flip back</button>
                      <button type="button" onClick={() => {setRevealedCards(prev=>({...prev,[activeFlashcard]:false}));setActiveFlashcard(i=>Math.min(list(opened.flashcards).length-1,i+1));}}>Got it! <span>→</span></button>
                    </div>
                    <span className="knowva-memory-card-decoration" aria-hidden="true">✳</span>
                  </div>
                </div>
              </div>;
            })()}
            <div className="knowva-memory-controls">
              <button type="button" disabled={activeFlashcard===0} onClick={() => setActiveFlashcard(i=>Math.max(0,i-1))}><span aria-hidden="true">←</span> Back</button>
              <div className="knowva-memory-dots">{list(opened.flashcards).map((_,i)=><button key={i} type="button" onClick={()=>setActiveFlashcard(i)} aria-label={`Go to card ${i+1}`} aria-current={activeFlashcard===i ? 'step' : undefined} className={activeFlashcard===i?'active':''}/>)}</div>
              <button type="button" disabled={activeFlashcard>=list(opened.flashcards).length-1} onClick={() => setActiveFlashcard(i=>Math.min(list(opened.flashcards).length-1,i+1))}>Next <span aria-hidden="true">→</span></button>
            </div>
            <p className="knowva-memory-footnote">A tiny learning game, made from your study material. ✨</p>
          </section>}
          {opened.noteFormat !== 'flashcards' && opened.noteFormat === 'diagram' && list(opened.conceptMap?.nodes).length > 0 && <section className="rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-center gap-2 text-sky-700"><Network size={17}/><p className="text-[10px] font-extrabold uppercase tracking-wider">Visual learning</p></div>
            <h2 className="mt-1 text-lg font-black text-slate-900">Concept map · {opened.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Each card is a real concept from your topic. The relationship line explains how it connects to the others.</p>
            <div className="mt-5 rounded-2xl bg-sky-700 px-4 py-3 text-center text-sm font-extrabold text-white">{opened.title}</div>
            <div className="my-2 flex justify-center"><span className="text-xl font-black text-sky-500" aria-hidden="true">↓</span></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {list(opened.conceptMap?.nodes).map((node,index)=><article key={index} className="min-w-0 rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4">
                <div className="flex items-start gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-black text-sky-700">{index+1}</span><div className="min-w-0"><h3 className="break-words text-sm font-extrabold text-slate-900">{node.name}</h3>{node.role && <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-sky-700">{node.role}</p>}</div></div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{node.explanation}</p>
                {node.connection && <div className="mt-3 rounded-xl border border-sky-100 bg-white p-3"><p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">Relationship</p><p className="mt-1 text-xs leading-5 text-slate-600">{node.connection}</p></div>}
              </article>)}
            </div>
          </section>}
                    {false && opened.noteFormat === 'quick' && <section className="overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
            <div className="bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-5 sm:p-7"><p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">One-page memory sheet</p><h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900">{opened.title}</h2><p className="mt-3 text-sm font-semibold leading-7 text-slate-700">{opened.centralIdea || opened.summary}</p></div>
            {list(opened.examPoints).length > 0 && <div className="border-t border-slate-100 p-5"><h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Remember these</h3><ul className="mt-3 space-y-2">{list(opened.examPoints).map((item,i)=><li key={i} className="flex gap-2 text-sm leading-6 text-slate-700"><span className="font-black text-sky-600">•</span>{item}</li>)}</ul></div>}
            {list(opened.definitions).length > 0 && <div className="border-t border-slate-100 p-5"><h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Key terms</h3><div className="mt-3 grid gap-2 sm:grid-cols-2">{list(opened.definitions).map((item,i)=><div key={i} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-bold text-slate-800">{item.term}</p><p className="mt-1 text-xs leading-5 text-slate-600">{item.definition}</p></div>)}</div></div>}
            {list(opened.memoryCues).length > 0 && <div className="border-t border-amber-100 bg-amber-50/50 p-5"><h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700">Memory triggers</h3>{list(opened.memoryCues).map((item,i)=><p key={i} className="mt-2 text-sm font-semibold leading-6 text-slate-700">{item}</p>)}</div>}
            {list(opened.vivaQuestions).length > 0 && <div className="border-t border-slate-100 p-5"><h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Test yourself</h3>{list(opened.vivaQuestions).map((item,i)=><p key={i} className="mt-2 text-sm leading-6 text-slate-700">{i+1}. {item}</p>)}</div>}
          </section>}
          {opened.noteFormat !== 'flashcards' && <>
          <section id="note-overview" className="scroll-mt-5 overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
            <div className="bg-gradient-to-br from-sky-50 via-white to-cyan-50 px-5 py-5 sm:px-7 sm:py-7">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sky-100 bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-700">{opened.noteFormat === "flashcards" ? "Memory deck" : "Exam notes"}</span>
                <span className="text-[11px] text-slate-500">{dateText(opened.createdAt)}</span>
              </div>
              <h2 className="max-w-3xl break-words text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">{opened.title}</h2>
              <div className="mt-5 rounded-2xl border border-white/90 bg-white/90 p-4 shadow-sm sm:p-5">
                <p className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-sky-700"><SparkleMark/> Central idea</p>
                <p className="whitespace-pre-wrap break-words text-sm font-semibold leading-7 text-slate-800 sm:text-[15px]">{opened.centralIdea || opened.summary || 'No central idea saved.'}</p>
              </div>
            </div>
            <div className="px-5 py-5 sm:px-7">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Big-picture overview</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 sm:text-[15px] sm:leading-8">{opened.summary || 'No summary saved.'}</p>
            </div>
          </section>

          {opened.noteFormat !== 'flashcards' && list(opened.sections).map((section,index)=><section id={`note-section-${index}`} key={index} className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-3 flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-xs font-black text-sky-700">{String(index+1).padStart(2,'0')}</span><h2 className="text-lg font-black leading-snug text-slate-900 sm:text-xl">{section.heading}</h2></div>
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 sm:text-[15px] sm:leading-8">{section.content}</p>
            {list(section.keyPoints).length > 0 && <ul className="mt-4 space-y-2 rounded-xl bg-sky-50/60 p-4">{list(section.keyPoints).map((point,i)=><li key={i} className="flex gap-2 text-sm leading-6 text-slate-700"><span className="font-black text-sky-600">•</span><span>{point}</span></li>)}</ul>}
          </section>)}

          {sections.length > 1 && <nav aria-label="Note contents" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-700"><ListTree size={16} className="text-sky-600"/> In this note</div>
            <div className="flex flex-wrap gap-2">{sections.slice(1).map(section => <button key={section.id} type="button" onClick={() => jumpTo(section.id)} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"><ChevronRight size={13}/>{section.label}</button>)}</div>
          </nav>}

          {list(opened.learningFlow).length > 0 && list(opened.sections).length === 0 && <section id="note-flow" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="The big picture" title="How the topic fits together" number="01"/>
            <ol className="mt-4 space-y-3">{list(opened.learningFlow).map((step, index) => <li key={index} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-xs font-extrabold text-sky-700">{index + 1}</span><span className="whitespace-pre-wrap break-words pt-0.5 text-sm leading-7 text-slate-700">{step}</span></li>)}</ol>
          </section>}

          {(hasConcepts || list(opened.keyConcepts).length > 0) && list(opened.sections).length === 0 && <section id="note-concepts" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeading eyebrow="Build understanding" title="Connected concepts" number="02"/>
              {hasConcepts && <button type="button" onClick={() => { setBigPictureOpen(value => !value); setSelectedConceptIndex(0); }} className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${bigPictureOpen ? 'border-sky-200 bg-sky-50 text-sky-700' : 'border-slate-200 bg-white text-slate-600 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700'}`}>
                {bigPictureOpen ? <X size={15}/> : <Network size={15}/>} {bigPictureOpen ? 'Back to concept cards' : 'See the Big Picture'}
              </button>}
            </div>
            {hasConcepts && bigPictureOpen && <BigPictureMap title={opened.title} nodes={list(opened.conceptMap?.nodes)} selectedIndex={selectedConceptIndex} onSelect={setSelectedConceptIndex}/>}
            {hasConcepts && !bigPictureOpen ? <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">{list(opened.conceptMap?.nodes).map((node, index) => <div key={index} className="group min-w-0 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/80 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md">
              <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-xs font-black text-sky-700">{String(index + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><h3 className="break-words text-[15px] font-extrabold leading-snug text-slate-900">{node.name}</h3>{node.role && <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-sky-700">{node.role}</p>}</div><button type="button" onClick={() => void copyText(`${node.name}\n\n${node.explanation}\n\nHow it connects: ${node.connection || 'Not specified'}`)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-sky-50 hover:text-sky-700" aria-label={`Copy ${node.name}`}><Copy size={14}/></button></div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{node.explanation}</p>
              {node.connection && <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50/70 p-3"><p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-700">How it connects</p><p className="whitespace-pre-wrap break-words text-xs leading-6 text-slate-700">{node.connection}</p></div>}
            </div>)}</div> : (!hasConcepts && list(opened.keyConcepts).length > 0) ? <div className="mt-4 flex flex-wrap gap-2">{list(opened.keyConcepts).map((item, index) => <span key={index} className="max-w-full break-words rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">{item}</span>)}</div> : null}
          </section>}

          {list(opened.definitions).length > 0 && list(opened.sections).length === 0 && <section id="note-definitions" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Essential vocabulary" title="Important definitions" number="03"/>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{list(opened.definitions).map((item, index) => <div key={index} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="break-words text-sm font-extrabold text-slate-900">{item.term}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{item.definition}</p></div>)}</div>
          </section>}

          {list(opened.mechanisms).some(Boolean) && list(opened.sections).length === 0 && <section id="note-mechanisms" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Understand the process" title="Processes and mechanisms" number="04"/>
            <div className="mt-4 space-y-3">{list(opened.mechanisms).filter(Boolean).map((item, index) => <p key={index} className="whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-7 text-slate-700">{item}</p>)}</div>
          </section>}

          {list(opened.examPoints).some(Boolean) && list(opened.sections).length === 0 && <section id="note-exam" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="For revision" title="Exam-focused points" number="05"/>
            <ul className="mt-4 space-y-3">{list(opened.examPoints).filter(Boolean).map((item, index) => <li key={index} className="flex gap-3 text-sm leading-7 text-slate-700"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-sky-500"/><span className="break-words">{item}</span></li>)}</ul>
          </section>}

          {list(opened.memoryCues).some(Boolean) && list(opened.sections).length === 0 && <section id="note-memory" className="scroll-mt-5 rounded-2xl border border-amber-100 bg-amber-50/40 p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Remember this" title="Memory cues" number="06"/>
            <div className="mt-4 space-y-3">{list(opened.memoryCues).filter(Boolean).map((item, index) => <p key={index} className="whitespace-pre-wrap break-words rounded-xl border border-amber-100 bg-white/80 p-4 text-sm leading-7 text-slate-700">{item}</p>)}</div>
          </section>}

          {list(opened.vivaQuestions).some(Boolean) && list(opened.sections).length === 0 && <section id="note-viva" className="scroll-mt-5 rounded-2xl border border-sky-100 bg-sky-50/40 p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Check your understanding" title="Viva questions" number="07"/>
            <div className="mt-4 space-y-3">{list(opened.vivaQuestions).filter(Boolean).map((item, index) => <div key={index} className="flex gap-3 rounded-xl border border-sky-100 bg-white p-4"><span className="text-xs font-black text-sky-600">Q{index + 1}</span><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{item}</p></div>)}</div>
          </section>}

          <footer className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-xs text-slate-500"><p className="font-semibold text-slate-700">Source material</p><p className="mt-1 break-words">{opened.sourceTitle || 'Study material'} · Saved {dateText(opened.createdAt)}</p></footer>
          </>}
        </div>
      </article>
    </main>;
  }

  return <main className="h-full min-h-0 w-full overflow-y-auto bg-[#f7faff] px-3 py-4 pb-28 text-left sm:px-5" style={{ WebkitOverflowScrolling: 'touch' }}>
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-sky-50 via-white to-cyan-50 p-5 sm:p-6">
          <div className="flex items-center gap-3"><div className="rounded-2xl bg-sky-100 p-3 text-sky-700"><BookOpen size={23}/></div><div><p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-sky-700">Your learning space</p><h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">Study Library</h1></div></div>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">Your saved learning guides, organised and ready whenever you need them.</p>
          <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full border border-white bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700">{uniqueNotes.length} saved {uniqueNotes.length === 1 ? 'note' : 'notes'}</span><span className="rounded-full border border-white bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-500">{uniqueNotes.filter(note => note.isFavorite).length} favorites</span></div>
        </div>
      </header>

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3 top-3.5 text-slate-400"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search your saved notes" className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white"/></div>
        <button type="button" onClick={() => setFavoritesOnly(value => !value)} className={`min-h-11 rounded-xl border px-4 text-xs font-bold transition ${favoritesOnly ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}><Star size={14} className="mr-2 inline"/>Favorites only</button>
      </section>

      {visibleNotes.length === 0 ? <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-9 text-center shadow-sm"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600"><FileText size={26}/></div><p className="mt-4 text-base font-extrabold text-slate-800">{uniqueNotes.length ? 'No matching notes' : 'Your library is ready'}</p><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{uniqueNotes.length ? 'Try another search or turn off the favorites filter.' : 'Create a study note from an answer in Ask and it will appear here.'}</p>{!uniqueNotes.length && <button type="button" onClick={onGoToAsk} className="mt-5 rounded-xl bg-sky-600 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-sky-700">Go to Ask</button>}</section> :
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">{visibleNotes.map(note => <article key={note.id} className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md sm:p-5">
          <div className="flex items-start gap-3"><div className="shrink-0 rounded-xl bg-sky-50 p-3 text-sky-700"><FileText size={19}/></div><div className="min-w-0 flex-1"><h2 className="break-words text-[15px] font-extrabold leading-snug text-slate-900">{note.title}</h2><p className="mt-2 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{note.centralIdea || note.summary}</p></div>{note.isFavorite && <Star size={16} className="shrink-0 fill-amber-400 text-amber-500"/>}</div>
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400"><span className="max-w-[65%] truncate">{note.sourceTitle || 'Study material'}</span><span>·</span><span>{dateText(note.createdAt)}</span></div>
          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={() => { setOpenedId(note.id); setActiveFlashcard(0); setRevealedCards({}); }} className="min-h-11 flex-1 rounded-xl bg-sky-600 px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-700">{note.noteFormat === "flashcards" ? "Study flashcards" : note.noteFormat === "exam" ? "Open exam notes" : note.noteFormat === "diagram" ? "Open diagram notes" : "Open revision note"}</button><button type="button" onClick={() => onToggleFavorite(note.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-amber-200 hover:bg-amber-50" aria-label="Toggle favorite"><Star size={16} className={note.isFavorite ? 'fill-amber-400 text-amber-500' : ''}/></button><button type="button" onClick={() => onDelete(note.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete note"><Trash2 size={16}/></button></div>
        </article>)}</section>}

      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><summary className="cursor-pointer text-xs font-bold text-slate-600">Uploaded study materials ({materials.length})</summary><div className="mt-3 space-y-2">{materials.map(item => <div key={item.id} className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">{item.name}</div>)}</div></details>
    </div>
  </main>;
}


function BigPictureMap({ title, nodes, selectedIndex, onSelect }: {
  title: string;
  nodes: { name: string; role: string; explanation: string; connection: string }[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  const safeNodes = nodes.slice(0, 12);
  const points = safeNodes.map((_, index) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / Math.max(safeNodes.length, 1);
    return { x: 50 + Math.cos(angle) * 36, y: 50 + Math.sin(angle) * 34 };
  });
  const links: { from: number; to: number }[] = [];
  safeNodes.forEach((node, index) => safeNodes.forEach((other, otherIndex) => {
    if (otherIndex > index && other.name && other.name.length > 2 && String(node.connection || '').toLowerCase().includes(other.name.toLowerCase())) links.push({ from: index, to: otherIndex });
  }));
  const selected = safeNodes[selectedIndex] || safeNodes[0];
  return <div className="mt-4 space-y-4">
    <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-3 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-sky-700">Explore the chapter</p><p className="mt-1 text-xs text-slate-500">Select a concept to explore its explanation and relationship.</p></div><span className="rounded-full border border-sky-100 bg-white px-3 py-1 text-[10px] font-bold text-slate-500">{safeNodes.length} concepts</span></div>
      <div className="relative mx-auto aspect-[1.12/1] w-full max-w-3xl overflow-hidden rounded-2xl border border-sky-100 bg-white/90 shadow-inner sm:aspect-[1.45/1]">
        <svg viewBox="0 0 1000 700" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {points.map((point, index) => <line key={`hub-${index}`} x1="500" y1="350" x2={point.x * 10} y2={point.y * 7} stroke={selectedIndex === index ? '#0284c7' : '#b9dff1'} strokeWidth={selectedIndex === index ? '4' : '2.5'} strokeOpacity=".85"/>)}
          {links.map((edge, index) => <line key={`link-${index}`} x1={points[edge.from].x * 10} y1={points[edge.from].y * 7} x2={points[edge.to].x * 10} y2={points[edge.to].y * 7} stroke="#7dd3fc" strokeWidth="3" strokeDasharray="8 9"/>)}
          <circle cx="500" cy="350" r="94" fill="#e0f2fe" opacity=".55"/><circle cx="500" cy="350" r="72" fill="#f0f9ff" stroke="#7dd3fc" strokeWidth="3"/>
        </svg>
        <div className="absolute left-1/2 top-1/2 z-10 flex h-[88px] w-[112px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-2xl border-2 border-sky-200 bg-white px-2 text-center shadow-lg sm:h-[104px] sm:w-[150px] sm:rounded-3xl"><Sparkles size={16} className="mb-1 text-sky-600"/><span className="line-clamp-3 break-words text-[10px] font-black leading-tight text-slate-800 sm:text-xs">{title}</span><span className="mt-1 text-[8px] font-bold uppercase tracking-wider text-sky-600">Main topic</span></div>
        {safeNodes.map((node, index) => <button key={index} type="button" onClick={() => onSelect(index)} style={{ left: `${points[index].x}%`, top: `${points[index].y}%` }} className={`absolute z-20 flex w-[clamp(86px,22%,150px)] -translate-x-1/2 -translate-y-1/2 flex-col items-start rounded-xl border px-2 py-2 text-left shadow-sm transition duration-200 hover:z-30 hover:scale-[1.04] sm:rounded-2xl sm:px-3 sm:py-2.5 ${selectedIndex === index ? 'border-sky-500 bg-sky-600 text-white shadow-lg shadow-sky-200' : 'border-sky-100 bg-white text-slate-800 hover:border-sky-300'}`}><span className={`mb-1 text-[8px] font-black uppercase tracking-wider sm:text-[9px] ${selectedIndex === index ? 'text-sky-100' : 'text-sky-600'}`}>Concept {index + 1}</span><span className="line-clamp-2 w-full break-words text-[10px] font-extrabold leading-tight sm:text-xs">{node.name}</span></button>)}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-500"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-500"/>Main topic connection</span><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full border border-sky-300 bg-sky-100"/>Concept</span><span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-sky-300"/>Mentioned relationship</span></div>
    </div>
    {selected && <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
      <div className="flex items-start gap-3 bg-sky-50/70 px-4 py-4 sm:px-5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-black text-white">{String(selectedIndex + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-sky-700">Selected concept</p><h3 className="mt-1 break-words text-base font-black text-slate-900">{selected.name}</h3>{selected.role && <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{selected.role}</p>}</div></div>
      <div className="space-y-3 p-4 sm:p-5"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{selected.explanation}</p>{selected.connection && <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3"><p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-700">How it connects</p><p className="whitespace-pre-wrap break-words text-xs leading-6 text-slate-700">{selected.connection}</p></div>}</div>
      <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 px-4 py-3"><button type="button" disabled={selectedIndex <= 0} onClick={() => onSelect(selectedIndex - 1)} className="rounded-lg px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-30">← Previous concept</button><button type="button" disabled={selectedIndex >= safeNodes.length - 1} onClick={() => onSelect(selectedIndex + 1)} className="rounded-lg px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-50 disabled:opacity-30">Next concept →</button></div>
    </section>}
    <p className="px-1 text-[10px] leading-5 text-slate-400">The main topic connects to each concept. Dashed links appear only when a saved connection description explicitly mentions another concept. This explorer uses existing note information; it does not generate or change any study content.</p>
  </div>;
}

function SectionHeading({ eyebrow, title, number }: { eyebrow: string; title: string; number: string }) {
  return <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] font-black text-slate-500">{number}</span><div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-sky-700">{eyebrow}</p><h2 className="mt-1 text-lg font-black tracking-tight text-slate-900 sm:text-xl">{title}</h2></div></div>;
}

function SparkleMark() {
  return <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-sky-500"/>;
}
