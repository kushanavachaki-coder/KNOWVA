import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, FileText, Search, Star, Trash2, Copy, Check, ListTree, ChevronRight } from 'lucide-react';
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
          <section id="note-overview" className="scroll-mt-5 overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
            <div className="bg-gradient-to-br from-sky-50 via-white to-cyan-50 px-5 py-5 sm:px-7 sm:py-7">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sky-100 bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-700">Learning guide</span>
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

          {sections.length > 1 && <nav aria-label="Note contents" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-700"><ListTree size={16} className="text-sky-600"/> In this note</div>
            <div className="flex flex-wrap gap-2">{sections.slice(1).map(section => <button key={section.id} type="button" onClick={() => jumpTo(section.id)} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"><ChevronRight size={13}/>{section.label}</button>)}</div>
          </nav>}

          {list(opened.learningFlow).length > 0 && <section id="note-flow" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="The big picture" title="How the topic fits together" number="01"/>
            <ol className="mt-4 space-y-3">{list(opened.learningFlow).map((step, index) => <li key={index} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-xs font-extrabold text-sky-700">{index + 1}</span><span className="whitespace-pre-wrap break-words pt-0.5 text-sm leading-7 text-slate-700">{step}</span></li>)}</ol>
          </section>}

          {(hasConcepts || list(opened.keyConcepts).length > 0) && <section id="note-concepts" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Build understanding" title="Connected concepts" number="02"/>
            {hasConcepts ? <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">{list(opened.conceptMap?.nodes).map((node, index) => <div key={index} className="group min-w-0 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/80 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md">
              <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-xs font-black text-sky-700">{String(index + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><h3 className="break-words text-[15px] font-extrabold leading-snug text-slate-900">{node.name}</h3>{node.role && <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-sky-700">{node.role}</p>}</div><button type="button" onClick={() => void copyText(`${node.name}\n\n${node.explanation}\n\nHow it connects: ${node.connection || 'Not specified'}`)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-sky-50 hover:text-sky-700" aria-label={`Copy ${node.name}`}><Copy size={14}/></button></div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{node.explanation}</p>
              {node.connection && <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50/70 p-3"><p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-700">How it connects</p><p className="whitespace-pre-wrap break-words text-xs leading-6 text-slate-700">{node.connection}</p></div>}
            </div>)}</div> : <div className="mt-4 flex flex-wrap gap-2">{list(opened.keyConcepts).map((item, index) => <span key={index} className="max-w-full break-words rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">{item}</span>)}</div>}
          </section>}

          {list(opened.definitions).length > 0 && <section id="note-definitions" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Essential vocabulary" title="Important definitions" number="03"/>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{list(opened.definitions).map((item, index) => <div key={index} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="break-words text-sm font-extrabold text-slate-900">{item.term}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{item.definition}</p></div>)}</div>
          </section>}

          {list(opened.mechanisms).some(Boolean) && <section id="note-mechanisms" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Understand the process" title="Processes and mechanisms" number="04"/>
            <div className="mt-4 space-y-3">{list(opened.mechanisms).filter(Boolean).map((item, index) => <p key={index} className="whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-7 text-slate-700">{item}</p>)}</div>
          </section>}

          {list(opened.examPoints).some(Boolean) && <section id="note-exam" className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="For revision" title="Exam-focused points" number="05"/>
            <ul className="mt-4 space-y-3">{list(opened.examPoints).filter(Boolean).map((item, index) => <li key={index} className="flex gap-3 text-sm leading-7 text-slate-700"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-sky-500"/><span className="break-words">{item}</span></li>)}</ul>
          </section>}

          {list(opened.memoryCues).some(Boolean) && <section id="note-memory" className="scroll-mt-5 rounded-2xl border border-amber-100 bg-amber-50/40 p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Remember this" title="Memory cues" number="06"/>
            <div className="mt-4 space-y-3">{list(opened.memoryCues).filter(Boolean).map((item, index) => <p key={index} className="whitespace-pre-wrap break-words rounded-xl border border-amber-100 bg-white/80 p-4 text-sm leading-7 text-slate-700">{item}</p>)}</div>
          </section>}

          {list(opened.vivaQuestions).some(Boolean) && <section id="note-viva" className="scroll-mt-5 rounded-2xl border border-sky-100 bg-sky-50/40 p-5 shadow-sm sm:p-6">
            <SectionHeading eyebrow="Check your understanding" title="Viva questions" number="07"/>
            <div className="mt-4 space-y-3">{list(opened.vivaQuestions).filter(Boolean).map((item, index) => <div key={index} className="flex gap-3 rounded-xl border border-sky-100 bg-white p-4"><span className="text-xs font-black text-sky-600">Q{index + 1}</span><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{item}</p></div>)}</div>
          </section>}

          <footer className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-xs text-slate-500"><p className="font-semibold text-slate-700">Source material</p><p className="mt-1 break-words">{opened.sourceTitle || 'Study material'} · Saved {dateText(opened.createdAt)}</p></footer>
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
          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={() => setOpenedId(note.id)} className="min-h-11 flex-1 rounded-xl bg-sky-600 px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-700">Open learning guide</button><button type="button" onClick={() => onToggleFavorite(note.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-amber-200 hover:bg-amber-50" aria-label="Toggle favorite"><Star size={16} className={note.isFavorite ? 'fill-amber-400 text-amber-500' : ''}/></button><button type="button" onClick={() => onDelete(note.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete note"><Trash2 size={16}/></button></div>
        </article>)}</section>}

      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><summary className="cursor-pointer text-xs font-bold text-slate-600">Uploaded study materials ({materials.length})</summary><div className="mt-3 space-y-2">{materials.map(item => <div key={item.id} className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">{item.name}</div>)}</div></details>
    </div>
  </main>;
}

function SectionHeading({ eyebrow, title, number }: { eyebrow: string; title: string; number: string }) {
  return <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] font-black text-slate-500">{number}</span><div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-sky-700">{eyebrow}</p><h2 className="mt-1 text-lg font-black tracking-tight text-slate-900 sm:text-xl">{title}</h2></div></div>;
}

function SparkleMark() {
  return <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-sky-500"/>;
}
