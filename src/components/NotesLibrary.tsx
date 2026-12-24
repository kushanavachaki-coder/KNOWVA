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

const safeArray = <T,>(value: T[] | undefined | null): T[] => Array.isArray(value) ? value : [];

export default function NotesLibrary({ notes, materials, onDelete, onToggleFavorite, onGoToAsk }: Props) {
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);

  const visibleNotes = useMemo(() => {
    const term = query.trim().toLowerCase();
    return notes.filter(note => {
      const matches = !term || String(note.title || '').toLowerCase().includes(term) || String(note.summary || '').toLowerCase().includes(term);
      return matches && (!favoritesOnly || !!note.isFavorite);
    });
  }, [notes, query, favoritesOnly]);

  const opened = notes.find(note => note.id === openedId) || null;
  const dateLabel = (value: Date | string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Saved note' : date.toLocaleDateString();
  };

  if (opened) {
    return (
      <main id="notes-section-container" className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 pb-28 text-left">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-sky-100 bg-white/95 py-3">
          <button type="button" onClick={() => setOpenedId(null)} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600" aria-label="Back to notes"><ArrowLeft size={19}/></button>
          <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">Saved study note</p><h1 className="truncate text-base font-bold text-slate-800">{opened.title}</h1></div>
          <button type="button" onClick={() => onToggleFavorite(opened.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200" aria-label="Toggle favorite"><Star size={18} className={opened.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}/></button>
        </header>
        <section className="space-y-5 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:p-6">
          <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Summary</p><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{opened.summary || 'No summary saved.'}</p></div>
          {safeArray(opened.keyConcepts).length > 0 && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Key concepts</p><div className="flex flex-wrap gap-2">{safeArray(opened.keyConcepts).map((item,index)=><span key={index} className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">{item}</span>)}</div></div>}
          {safeArray(opened.definitions).length > 0 && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Important definitions</p><div className="space-y-3">{safeArray(opened.definitions).map((item,index)=><div key={index} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-bold text-slate-800">{item.term}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{item.definition}</p></div>)}</div></div>}
          {safeArray(opened.mechanisms).filter(Boolean).length > 0 && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Processes and mechanisms</p>{safeArray(opened.mechanisms).filter(Boolean).map((item,index)=><p key={index} className="mb-2 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm leading-7 text-slate-700">{item}</p>)}</div>}
          {safeArray(opened.examPoints).filter(Boolean).length > 0 && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Exam-focused points</p><ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">{safeArray(opened.examPoints).filter(Boolean).map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
          {safeArray(opened.memoryCues).filter(Boolean).length > 0 && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Memory cues</p>{safeArray(opened.memoryCues).filter(Boolean).map((item,index)=><p key={index} className="whitespace-pre-wrap break-words rounded-xl bg-amber-50 p-3 text-sm leading-6 text-slate-700">{item}</p>)}</div>}
          {safeArray(opened.vivaQuestions).filter(Boolean).length > 0 && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-600">Viva questions</p>{safeArray(opened.vivaQuestions).filter(Boolean).map((item,index)=><p key={index} className="whitespace-pre-wrap break-words rounded-xl bg-sky-50 p-3 text-sm leading-6 text-slate-700">{item}</p>)}</div>}
          <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-400">Source: {opened.sourceTitle || 'Study material'} · Saved {dateLabel(opened.createdAt)}</div>
        </section>
        <button type="button" onClick={() => setOpenedId(null)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600">Back to all notes</button>
      </main>
    );
  }

  return (
    <main id="notes-section-container" className="mx-auto w-full max-w-5xl space-y-5 px-3 py-4 pb-28 text-left">
      <header className="rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 to-white p-5">
        <div className="flex items-center gap-3"><div className="rounded-xl bg-white p-3 text-sky-600 shadow-sm"><BookOpen size={22}/></div><div><h1 className="text-lg font-bold text-slate-800">Your Study Library</h1><p className="mt-1 text-xs text-slate-500">Saved notes in one clear, easy-to-read place.</p></div></div>
      </header>
      <section className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-white p-3 sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search saved notes" className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm outline-none focus:border-sky-400"/></div>
        <button type="button" onClick={()=>setFavoritesOnly(value=>!value)} className={`min-h-11 rounded-xl border px-4 text-xs font-bold ${favoritesOnly ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-600'}`}><Star size={14} className="mr-2 inline"/>Favorites</button>
      </section>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {visibleNotes.map(note=><article key={note.id} className="min-w-0 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3"><div className="rounded-xl bg-sky-50 p-2.5 text-sky-600"><FileText size={19}/></div><div className="min-w-0 flex-1"><h2 className="break-words text-sm font-bold text-slate-800">{note.title}</h2><p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-xs leading-5 text-slate-500">{note.summary}</p><p className="mt-2 truncate text-[10px] text-slate-400">{note.sourceTitle || 'Study material'} · {dateLabel(note.createdAt)}</p></div></div>
          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={()=>setOpenedId(note.id)} className="min-h-10 flex-1 rounded-xl bg-sky-600 px-3 text-xs font-bold text-white">Open note</button><button type="button" onClick={()=>onToggleFavorite(note.id)} className="flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200" aria-label="Toggle favorite"><Star size={16} className={note.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}/></button><button type="button" onClick={()=>onDelete(note.id)} className="flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-400" aria-label="Delete note"><Trash2 size={16}/></button></div>
        </article>)}
      </section>
      {visibleNotes.length===0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><FileText size={28} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">{notes.length ? 'No matching notes' : 'No saved study notes yet'}</p><p className="mt-1 text-xs text-slate-500">Create a study note from an answer in Ask and it will appear here.</p><button type="button" onClick={onGoToAsk} className="mt-4 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white">Go to Ask</button></div>}
      <details className="rounded-2xl border border-slate-200 bg-white p-4"><summary className="cursor-pointer text-xs font-bold text-slate-600">Uploaded study materials ({materials.length})</summary><div className="mt-3 space-y-2">{materials.map(item=><div key={item.id} className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{item.name}</div>)}</div></details>
    </main>
  );
}
