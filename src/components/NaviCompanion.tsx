import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Brain, GraduationCap, Minimize2, Sparkles, Zap, X } from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiTimeout';
import { TabType, StudyMaterial, StudyNote, User } from '../types';

interface Props {
  user: User;
  activeTab: TabType;
  materials: StudyMaterial[];
  notes: StudyNote[];
  recentMessages: { sender: string; text: string }[];
  onNavigate: (tab: TabType) => void;
}
type Action = { type: 'navigate' | 'none'; tab?: TabType; label?: string };
type ChatMessage = { id: string; role: 'user' | 'assistant'; text: string; action?: Action };

const tabs: Array<{tab: TabType; label: string; words: string[]}> = [
  {tab:'home',label:'Home',words:['home','dashboard']},
  {tab:'ask',label:'Ask',words:['ask','doubt','question','study workspace','chat']},
  {tab:'viva',label:'Viva',words:['viva','oral exam','mock exam','examiner']},
  {tab:'notes',label:'Notes',words:['notes','flashcard','flash cards','exam notes','saved note','study library']},
  {tab:'progress',label:'Progress',words:['progress','performance','weak topic','weakness','analytics']},
  {tab:'revision',label:'Revision',words:['revision','revise','review session']},
  {tab:'profile',label:'Profile',words:['profile','settings','account']}
];
const suggestions: Record<string,string[]> = {
  home:['What should I study next?','Show my saved notes','Help me get started'],
  ask:['How do I turn an answer into notes?','Where are my flashcards?','What should I do after studying?'],
  notes:['Help me choose what to revise','Where can I practise a Viva?','Show my progress'],
  viva:['How does adaptive Viva work?','Where can I review weak topics?','Open my saved notes'],
  progress:['What should I work on next?','Start a revision session','Open my saved notes'],
  revision:['How should I prepare for a Viva?','Show my progress','Open Ask']
};
function directTab(text: string): {tab:TabType;label:string}|null {
  const value=text.toLowerCase().trim();
  if (!/^(please )?(take me|go|open|show|navigate|switch|move|bring me|let me see|i want to see)/.test(value) && !/^(my )?(saved )?(notes|flashcards|flash cards|progress|viva|revision|dashboard|home|profile)$/.test(value)) return null;
  for (const item of tabs) if (item.words.some(word=>value.includes(word))) return {tab:item.tab,label:item.label};
  if (value.includes('create note') || value.includes('make notes') || value.includes('generate notes')) return {tab:'ask',label:'Ask'};
  return null;
}

function PicoFace({large=false}:{large?:boolean}) {
  return <div className={large ? "pico-face pico-face-large relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] border border-white/35 bg-white/20 shadow-inner" : "pico-face relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] border-2 border-white/80 bg-gradient-to-br from-[#DDF6FF] to-[#8EDCFF] shadow-[0_5px_14px_rgba(5,70,130,0.25)]"}>
    <span className="absolute -top-[7px] left-1/2 h-[9px] w-[3px] -translate-x-1/2 rounded-full bg-[#B9F0FF]"/>
    <span className="absolute -top-[11px] left-1/2 h-[6px] w-[6px] -translate-x-1/2 rounded-full bg-[#FFE08A] shadow-[0_0_8px_rgba(255,224,138,.9)]"/>
    <span className="absolute -left-[5px] top-[17px] h-[12px] w-[5px] rounded-l-full border border-white/70 bg-[#8EDCFF]"/>
    <span className="absolute -right-[5px] top-[17px] h-[12px] w-[5px] rounded-r-full border border-white/70 bg-[#8EDCFF]"/>
    <span className="relative flex h-[29px] w-[36px] items-center justify-center gap-[7px] rounded-[11px] border border-[#A8E9FF] bg-[#164C82] shadow-inner">
      <i className="pico-eye h-[6px] w-[6px] rounded-full bg-[#A9F5FF] shadow-[0_0_7px_#8DEBFF]"/>
      <i className="pico-eye h-[6px] w-[6px] rounded-full bg-[#A9F5FF] shadow-[0_0_7px_#8DEBFF]"/>
      <span className="absolute bottom-[4px] left-1/2 h-[3px] w-[9px] -translate-x-1/2 rounded-full bg-[#FFCF83]"/>
    </span>
    <span className="absolute -bottom-[2px] left-1/2 h-[3px] w-[16px] -translate-x-1/2 rounded-full bg-white/80"/>
  </div>;
}

export default function NaviCompanion({user,activeTab,materials,notes,recentMessages,onNavigate}:Props) {
  const [open,setOpen]=useState(false);
  const [input,setInput]=useState('');
  const [loading,setLoading]=useState(false);
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const scrollRef=useRef<HTMLDivElement>(null);
  const inputRef=useRef<HTMLInputElement>(null);
  // Keep the mobile keyboard closed when Pico opens; focus automatically on desktop only.
  useEffect(()=>{if(open&&window.matchMedia('(min-width: 640px)').matches){const timer=window.setTimeout(()=>inputRef.current?.focus(),120);return()=>window.clearTimeout(timer);}},[open]);
  // Avoid animated scroll on every loading-state change; jump only when a message arrives.
  useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=scrollRef.current.scrollHeight;},[messages]);

  const send=async(raw:string)=>{
    const text=raw.trim(); if(!text||loading)return;
    setInput('');
    setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'user',text}]);
    const destination=directTab(text);
    if(destination){
      setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'assistant',text:'I can take you straight to '+destination.label+'. Your specialist tools will handle the learning work there.',action:{type:'navigate',tab:destination.tab,label:'Open '+destination.label}}]);
      return;
    }
    setLoading(true);
    try{
      const response=await fetchWithTimeout('/api/navi/guide',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          message:text,
          history:messages.slice(-6).map(item=>({role:item.role,text:item.text})),
          context:{
            currentSection:activeTab,studentName:user.name,studyLevel:user.studyLevel,subjects:user.subjects||[],
            uploadedMaterials:materials.slice(0,12).map(item=>item.name),
            savedNotes:notes.slice(0,16).map(item=>({title:item.title,format:item.noteFormat||'exam',favorite:!!item.isFavorite})),
            activityCounts:{materials:materials.length,notes:notes.length,questionsAsked:recentMessages.filter(item=>item.sender==='user').length},
            recentStudyConversation:recentMessages.slice(-4).map(item=>({role:item.sender,text:item.text.slice(0,450)}))
          }
        })
      },30000);
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.message||data.error||'Pico could not connect right now.');
      const action=data.action&&data.action.type==='navigate'&&tabs.some(item=>item.tab===data.action.tab)?data.action:undefined;
      setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'assistant',text:String(data.message||'I can help you find the right place in Knowva.'),action}]);
    }catch(error:any){
      setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'assistant',text:error?.message||'I lost connection for a moment. Please try again.'}]);
    }finally{setLoading(false);}
  };
  const apply=(action?:Action)=>{if(action?.type==='navigate'&&action.tab&&tabs.some(item=>item.tab===action.tab)){onNavigate(action.tab);setOpen(false);}};

  return <div className="fixed bottom-[86px] right-4 z-[80] sm:bottom-6 sm:right-6" aria-live="polite">
    {open&&<section className="pico-panel mb-3 flex h-[min(590px,calc(100dvh-130px))] w-[min(390px,calc(100vw-28px))] flex-col overflow-hidden rounded-[28px] border border-sky-100 bg-white shadow-[0_24px_80px_rgba(24,92,150,0.24)] md:h-[min(760px,calc(100dvh-56px))] md:w-[min(820px,calc(100vw-56px))] md:rounded-[30px]" role="dialog" aria-label="Pico study companion">
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#126FCB] via-[#248FE4] to-[#5ABCF4] px-4 pb-4 pt-4 text-white">
          <div className="pointer-events-none absolute -right-7 -top-10 h-32 w-32 rounded-full border border-white/20"/><div className="pointer-events-none absolute right-8 top-7 h-16 w-16 rounded-full border border-white/20"/>
          <div className="relative flex items-center gap-3">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-[18px] border border-white/30 bg-white/20 shadow-inner"><PicoFace large/><span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-sky-500 bg-emerald-300"/></div>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5"><h2 className="text-[17px] font-black">Pico</h2><span className="rounded-full border border-white/25 bg-white/15 px-2 py-0.5 text-[9px] font-bold">KNOWVA GUIDE</span></div><p className="mt-0.5 text-[11px] font-medium text-sky-50">Your learning journey, connected.</p></div>
            <button onClick={()=>setOpen(false)} className="rounded-xl p-2 text-white/90 hover:bg-white/15" aria-label="Minimise Pico"><Minimize2 size={17}/></button>
            <button onClick={()=>{setOpen(false);setMessages([]);}} className="rounded-xl p-2 text-white/90 hover:bg-white/15" aria-label="Close Pico"><X size={17}/></button>
          </div>
          <div className="relative mt-3 flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-semibold"><Zap size={13}/> Knows your current section and saved study workspace</div>
        </div>
        <div className="pico-desktop-layout min-h-0 flex-1">
          <aside className="pico-desktop-sidebar hidden md:flex">
            <div className="pico-sidebar-intro">
              <span className="pico-sidebar-kicker">YOUR STUDY SPACE</span>
              <strong>Let's make progress.</strong>
              <p>I'm keeping an eye on the tools and materials you already have in Knowva.</p>
            </div>
            <div className="pico-sidebar-stats">
              <div><strong>{materials.length}</strong><span>Materials</span></div>
              <div><strong>{notes.length}</strong><span>Saved notes</span></div>
              <div><strong>{recentMessages.filter(item=>item.sender==='user').length}</strong><span>Questions</span></div>
            </div>
            <div className="pico-sidebar-label">JUMP INTO KNOWVA</div>
            {tabs.map((item,index)=><button key={item.tab} type="button" className={`pico-sidebar-link ${activeTab===item.tab?'is-active':''}`} onClick={()=>{onNavigate(item.tab);setOpen(false);}}>
              <span className="pico-sidebar-link-icon">{['⌂','✳','◉','▤','↗','↻','○'][index]}</span>
              <span>{item.label}</span><ArrowUpRight size={13}/>
            </button>)}
            <div className="pico-sidebar-tip"><Sparkles size={14}/><span>Ask what to do next and I'll guide you using your current workspace.</span></div>
          </aside>
          <div className="pico-chat-column">
        <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#F5FAFF] px-3.5 py-4 md:px-5 md:py-5" style={{WebkitOverflowScrolling:'touch',overscrollBehaviorY:'contain',touchAction:'pan-y'}}>
          {messages.length===0?<div className="space-y-4">
            <div className="rounded-[22px] border border-sky-100 bg-white p-4 shadow-sm"><div className="mb-2 flex items-center gap-2 text-sky-700"><Sparkles size={16}/><span className="text-[10px] font-black uppercase tracking-[0.14em]">A little direction goes a long way</span></div><p className="text-[13px] font-semibold leading-relaxed text-slate-700">Hi{user.name&&user.name!=='Student'?', '+user.name.split(' ')[0]:''}! I'm Pico. I connect Knowva's tools, help you find things and suggest a useful next step.</p><p className="mt-2 text-[11px] leading-relaxed text-slate-500">I won't replace Ask, Viva or Revision. I'll help you use them together.</p></div>
            <div className="grid grid-cols-2 gap-2">{(suggestions[activeTab]||suggestions.home).map((item,index)=><button key={item} onClick={()=>void send(item)} className="group flex min-h-[66px] items-center gap-2 rounded-2xl border border-sky-100 bg-white px-3 py-2.5 text-left text-[11px] font-bold leading-snug text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 active:scale-[0.98]"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">{index===0?<Brain size={14}/>:index===1?<BookOpen size={14}/>:<GraduationCap size={14}/>}</span><span>{item}</span><ArrowUpRight size={12} className="ml-auto shrink-0 text-sky-500"/></button>)}</div>
            <div className="text-center text-[9px] font-medium text-slate-400">{activeTab.toUpperCase()} · {materials.length} materials · {notes.length} saved notes</div>
          </div>:messages.map(item=><div key={item.id} className={item.role==='user'?'flex justify-end':'flex justify-start'}><div className={item.role==='user'?'max-w-[88%] rounded-[20px] rounded-br-md bg-[#197DD3] px-3.5 py-2.5 text-[12px] font-medium leading-relaxed text-white shadow-sm':'max-w-[92%] rounded-[20px] rounded-bl-md border border-sky-100 bg-white px-3.5 py-3 text-[12px] leading-relaxed text-slate-700 shadow-sm'}>{item.role==='assistant'&&<div className="mb-1.5 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-sky-600"><Sparkles size={11}/> Pico</div>}<p className="whitespace-pre-wrap">{item.text}</p>{item.action?.type==='navigate'&&<button onClick={()=>apply(item.action)} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#147BD0] to-[#37A7ED] px-3 py-2 text-[10px] font-extrabold text-white shadow-md"> {item.action.label||'Open section'} <ArrowUpRight size={13}/></button>}</div></div>)}
          {loading&&<div className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-3 py-3 text-[11px] font-semibold text-sky-700"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500"/><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500 [animation-delay:120ms]"/><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500 [animation-delay:240ms]"/></span> Connecting the dots in your study workspace…</div>}
        </div>
        <div className="shrink-0 border-t border-sky-100 bg-white p-3">
          {messages.length>0&&<div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">{(suggestions[activeTab]||suggestions.home).slice(0,2).map(item=><button key={item} onClick={()=>void send(item)} disabled={loading} className="shrink-0 rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1.5 text-[9px] font-bold text-sky-700 disabled:opacity-50">{item}</button>)}</div>}
          <form onSubmit={event=>{event.preventDefault();void send(input);}} className="flex items-center gap-2 rounded-[18px] border border-sky-200 bg-[#F7FBFF] p-1.5 pl-3 shadow-inner focus-within:border-sky-400"><input ref={inputRef} value={input} onChange={event=>setInput(event.target.value)} placeholder="Ask Pico about your Knowva journey…" className="min-w-0 flex-1 bg-transparent py-2 text-[12px] font-medium text-slate-700 outline-none placeholder:text-slate-400" disabled={loading}/><button type="submit" disabled={!input.trim()||loading} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-br from-[#147BD0] to-[#43B4F2] text-white shadow-md disabled:opacity-40" aria-label="Send to Pico"><ArrowUpRight size={17}/></button></form>
          <p className="mt-1.5 text-center text-[9px] font-medium text-slate-400">Pico guides and navigates. Your specialist study tools remain in charge.</p>
        </div>
          </div>
        </div>
      </section>}
    <button type="button" onClick={()=>setOpen(value=>!value)} className="group relative ml-auto flex h-[58px] w-[58px] items-center justify-center rounded-[21px] border border-white/70 bg-gradient-to-br from-[#116FCB] via-[#2696E8] to-[#63C6F6] text-white shadow-[0_10px_28px_rgba(24,126,205,0.34)] ring-4 ring-sky-100/70" aria-label={open?'Close Pico assistant':'Open Pico assistant'} title="Meet Pico"><span className="pico-trigger-halo absolute -inset-1 rounded-[24px] border border-sky-200/80"/><span className="absolute inset-0 rounded-[21px] border border-white/50"/><PicoFace/><span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#FFCB63] px-1 text-[8px] font-black text-[#714600]">N</span></button>
  </div>;
}
