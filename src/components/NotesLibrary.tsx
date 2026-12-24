import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, FileText, Search, Star, Trash2 } from 'lucide-react';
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
  const uniqueNotes = useMemo(() => Array.from(new Map(notes.map(note => [note.id, note])).values()), [notes]);
  const visibleNotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    return uniqueNotes.filter(note =>
      (!favoritesOnly || note.isFavorite) &&
      (!term || String(note.title || '').toLowerCase().includes(term) || String(note.summary || '').toLowerCase().includes(term))
    );
  }, [uniqueNotes, search, favoritesOnly]);
  const opened = uniqueNotes.find(note => note.id === openedId) || null;

  if (opened) {
    return <main className="flex h-full min-h-0 w-full flex-col bg-white text-left" style={{height:'100%',minHeight:0}}>
      <header className="z-10 flex shrink-0 items-center gap-3 border-b border-sky-100 bg-white px-3 py-3 sm:px-5">
        <button type="button" onClick={() => setOpenedId(null)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200" aria-label="Back to notes"><ArrowLeft size={19}/></button>
        <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">Saved study note</p><h1 className="break-words text-base font-bold text-slate-800">{opened.title}</h1></div>
        <button type="button" onClick={() => onToggleFavorite(opened.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200" aria-label="Toggle favorite"><Star size={18} className={opened.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}/></button>
      </header>
      <article className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-5 pb-10 sm:px-6" style={{WebkitOverflowScrolling:'touch'}}>
        <div className="mx-auto max-w-3xl space-y-6">
          <section className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-700">Central idea</p><p className="whitespace-pre-wrap break-words text-sm font-semibold leading-7 text-slate-800">{opened.centralIdea || opened.summary || 'No central idea saved.'}</p></section>
          <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Big-picture overview</p><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{opened.summary || 'No summary saved.'}</p></section>
          {list(opened.learningFlow).length>0 && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">How the topic fits together</p><ol className="space-y-2">{list(opened.learningFlow).map((step,index)=><li key={index} className="flex gap-3 rounded-xl border border-slate-100 bg-white p-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[11px] font-bold text-sky-700">{index+1}</span><span className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{step}</span></li>)}</ol></section>}
          {list(opened.conceptMap?.nodes).length>0 ? <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Concept map · connected ideas</p><div className="space-y-3">{list(opened.conceptMap?.nodes).map((node,index)=><div key={index} className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-xs font-black text-sky-700">{index+1}</span><div className="min-w-0 flex-1"><h2 className="break-words text-sm font-bold text-slate-800">{node.name}</h2>{node.role && <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-sky-600">{node.role}</p>}<p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{node.explanation}</p>{node.connection && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-600"><strong className="text-slate-700">How it connects:</strong> {node.connection}</p>}</div></div></div>)}</div></section> : list(opened.keyConcepts).length>0 && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Key concepts</p><div className="flex flex-wrap gap-2">{list(opened.keyConcepts).map((item,index)=><span key={index} className="max-w-full break-words rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">{item}</span>)}</div></section>}
          {list(opened.definitions).length>0 && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Important definitions</p><div className="space-y-3">{list(opened.definitions).map((item,index)=><div key={index} className="rounded-xl bg-slate-50 p-3"><p className="break-words text-sm font-bold text-slate-800">{item.term}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{item.definition}</p></div>)}</div></section>}
          {list(opened.mechanisms).some(Boolean) && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Processes and mechanisms</p>{list(opened.mechanisms).filter(Boolean).map((item,index)=><p key={index} className="mb-2 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm leading-7 text-slate-700">{item}</p>)}</section>}
          {list(opened.examPoints).some(Boolean) && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Exam-focused points</p><ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">{list(opened.examPoints).filter(Boolean).map((item,index)=><li key={index} className="break-words">{item}</li>)}</ul></section>}
          {list(opened.memoryCues).some(Boolean) && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Memory cues</p>{list(opened.memoryCues).filter(Boolean).map((item,index)=><p key={index} className="whitespace-pre-wrap break-words rounded-xl bg-amber-50 p-3 text-sm leading-6 text-slate-700">{item}</p>)}</section>}
          {list(opened.vivaQuestions).some(Boolean) && <section><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Viva questions</p>{list(opened.vivaQuestions).filter(Boolean).map((item,index)=><p key={index} className="whitespace-pre-wrap break-words rounded-xl bg-sky-50 p-3 text-sm leading-6 text-slate-700">{item}</p>)}</section>}
          <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-400">Source: {opened.sourceTitle || 'Study material'} · Saved {dateText(opened.createdAt)}</p>
        </div>
      </article>
    </main>;
  }

  return <main className="h-full min-h-0 w-full overflow-y-auto bg-[#f8fbff] px-3 py-4 pb-28 text-left sm:px-5" style={{WebkitOverflowScrolling:'touch'}}>
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="rounded-2xl border border-sky-100 bg-white p-4"><div className="flex items-center gap-3"><div className="rounded-xl bg-sky-50 p-3 text-sky-600"><BookOpen size={22}/></div><div><h1 className="text-lg font-bold text-slate-800">Your Study Library</h1><p className="mt-1 text-xs text-slate-500">Your saved study notes, in one place.</p></div></div></header>
      <section className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-white p-3 sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search saved notes" className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm outline-none focus:border-sky-400"/></div>
        <button type="button" onClick={()=>setFavoritesOnly(value=>!value)} className={`min-h-11 rounded-xl border px-4 text-xs font-bold ${favoritesOnly?'border-amber-200 bg-amber-50 text-amber-700':'border-slate-200 bg-white text-slate-600'}`}><Star size={14} className="mr-2 inline"/>Favorites</button>
      </section>
      {visibleNotes.length===0 ? <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><FileText size={28} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">{uniqueNotes.length?'No matching notes':'No saved study notes yet'}</p><p className="mt-1 text-xs text-slate-500">Create a study note from an answer in Ask and it will appear here.</p><button type="button" onClick={onGoToAsk} className="mt-4 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white">Go to Ask</button></section> :
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">{visibleNotes.map(note=><article key={note.id} className="min-w-0 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3"><div className="shrink-0 rounded-xl bg-sky-50 p-2.5 text-sky-600"><FileText size={19}/></div><div className="min-w-0 flex-1"><h2 className="break-words text-sm font-bold text-slate-800">{note.title}</h2><p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-xs leading-5 text-slate-500">{note.summary}</p><p className="mt-2 truncate text-[10px] text-slate-400">{note.sourceTitle||'Study material'} · {dateText(note.createdAt)}</p></div></div>
        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={()=>setOpenedId(note.id)} className="min-h-11 flex-1 rounded-xl bg-sky-600 px-3 text-xs font-bold text-white">Open note</button><button type="button" onClick={()=>onToggleFavorite(note.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200" aria-label="Toggle favorite"><Star size={16} className={note.isFavorite?'fill-amber-400 text-amber-500':'text-slate-400'}/></button><button type="button" onClick={()=>onDelete(note.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400" aria-label="Delete note"><Trash2 size={16}/></button></div>
      </article>)}</section>}
      <details className="rounded-2xl border border-slate-200 bg-white p-4"><summary className="cursor-pointer text-xs font-bold text-slate-600">Uploaded study materials ({materials.length})</summary><div className="mt-3 space-y-2">{materials.map(item=><div key={item.id} className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{item.name}</div>)}</div></details>
    </div>
  </main>;
}
