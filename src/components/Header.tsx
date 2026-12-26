/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { 
  Home,
  MessageSquare, 
  Mic, 
  BarChart2, 
  BookOpen, 
  Bell,
  User as UserIcon,
  Brain,
  X,
  Sparkles,
  FileText,
  Layers,
  Flame
} from 'lucide-react';
import { Message, StudyMaterial, StudyNote, TabType } from '../types';

interface HeaderProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  materialsCount: number;
  userId: string;
  materials: StudyMaterial[];
  savedStudyNotes: StudyNote[];
  messages: Message[];
}

export default function Header({ activeTab, onTabChange, materialsCount, userId, materials, savedStudyNotes, messages }: HeaderProps) {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState<'all' | 'study' | 'insights' | 'for-you'>('all');
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(`knowva-read-notifications-${userId}`) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch {
      return [];
    }
  });
  const notificationItems = useMemo(() => {
    const items: { id: string; category: 'study' | 'insights' | 'for-you'; title: string; body: string; date: Date; icon: 'file' | 'note' | 'question' | 'sparkle' }[] = [];
    materials.forEach((material) => items.push({
      id: `upload-${material.id}`, category: 'study', title: 'Study material added',
      body: `${material.name} is now part of your Knowva library.`,
      date: new Date(material.uploadedAt), icon: 'file'
    }));
    savedStudyNotes.forEach((note) => items.push({
      id: `note-${note.id}`, category: 'study', title: note.noteFormat === 'flashcards' ? 'Flashcards saved' : 'Study notes saved',
      body: `${note.title} is ready in your saved study collection.`,
      date: new Date(note.createdAt), icon: 'note'
    }));
    const userMessages = messages.filter((message) => message.sender === 'user');
    const thisWeek = items.filter((item) => Number.isFinite(item.date.getTime()) && Date.now() - item.date.getTime() <= 7 * 24 * 60 * 60 * 1000 && item.date.getTime() <= Date.now()).length;
    if (materials.length || savedStudyNotes.length || userMessages.length) {
      items.push({
        id: `learning-snapshot-${materials.length}-${savedStudyNotes.length}-${userMessages.length}-${thisWeek}`, category: 'insights', title: 'Your learning snapshot',
        body: `You have ${materials.length} study material${materials.length === 1 ? '' : 's'}, ${savedStudyNotes.length} saved study item${savedStudyNotes.length === 1 ? '' : 's'} and ${userMessages.length} questions explored. ${thisWeek ? `${thisWeek} recorded activities appear in the last seven days.` : 'Your activity history is ready whenever you return to studying.'}`,
        date: new Date(), icon: 'sparkle'
      });
    }
    if (savedStudyNotes.length >= 10 || materials.length >= 5 || userMessages.length >= 25) {
      const milestone = savedStudyNotes.length >= 10 ? '10 saved study items' : materials.length >= 5 ? '5 study materials' : '25 questions explored';
      items.push({
        id: `milestone-${milestone}`, category: 'insights', title: 'A learning milestone to celebrate',
        body: `You have reached ${milestone}. Your steady work is building a useful study library.`,
        date: new Date(), icon: 'sparkle'
      });
    }
    if (materials.length && !savedStudyNotes.length) {
      items.push({
        id: 'gentle-nudge-notes', category: 'for-you', title: 'A suggestion for your next study session',
        body: 'You have study material in your library. Turning key ideas into short notes or flashcards can make later revision easier.',
        date: new Date(), icon: 'sparkle'
      });
    } else if (savedStudyNotes.length && !userMessages.length) {
      items.push({
        id: 'gentle-nudge-ask', category: 'for-you', title: 'A suggestion for your next study session',
        body: 'Your saved study items are ready. Asking a few questions about a difficult concept can help check your understanding.',
        date: new Date(), icon: 'sparkle'
      });
    }
    return items.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [materials, savedStudyNotes, messages]);
  const unreadNotificationCount = notificationItems.filter((item) => !readNotificationIds.includes(item.id)).length;
  useEffect(() => {
    try { localStorage.setItem(`knowva-read-notifications-${userId}`, JSON.stringify(readNotificationIds)); } catch { /* storage may be unavailable */ }
  }, [readNotificationIds, userId]);
  const [isMobilePerformanceMode, setIsMobilePerformanceMode] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobilePerformanceMode(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  
  const notificationPanel = (
    <AnimatePresence>
                  {isNotificationsOpen && (
                  <>
                    <motion.button aria-label="Close notifications" className="kv-notification-backdrop fixed inset-0 z-40 cursor-default bg-slate-900/10 backdrop-blur-[2px]" onClick={() => setIsNotificationsOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: isMobilePerformanceMode ? 0.12 : 0.16 }} />
                    <motion.section
                    initial={isMobilePerformanceMode ? { opacity: 0, y: 12 } : { opacity: 0, y: -10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, ...(isMobilePerformanceMode ? {} : { scale: 1 }) }}
                    exit={isMobilePerformanceMode ? { opacity: 0, y: 3 } : { opacity: 0, y: -8, scale: 0.98 }}
                    transition={isMobilePerformanceMode ? {
                      opacity: { duration: 0.18, ease: "linear" },
                      y: { duration: 0.18, ease: [0.4, 0, 1, 1] }
                    } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'top right', willChange: isMobilePerformanceMode ? 'opacity, transform' : undefined }}
                      className="kv-notification-panel absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] max-h-[min(640px,calc(100dvh-112px))] overflow-hidden rounded-2xl border border-sky-100/90 bg-white/95 backdrop-blur-xl shadow-[0_22px_70px_rgba(15,55,100,0.24)] flex flex-col"
                    >
                      <div className="p-4 border-b border-sky-50 bg-gradient-to-br from-sky-50 to-white">
                        <div className="flex items-start justify-between gap-3">
                          <div><h2 className="text-base font-black text-slate-900">Notifications</h2><p className="text-[11px] text-slate-500 mt-0.5">Your learning activity and helpful updates</p></div>
                          <button onClick={() => setIsNotificationsOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-sky-100" aria-label="Close"><X className="w-4 h-4" /></button>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex gap-1.5">
                            {(['all', 'study', 'insights', 'for-you'] as const).map((filter) => <button key={filter} onClick={() => setNotificationFilter(filter)} className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${notificationFilter === filter ? 'bg-sky-600 text-white' : 'bg-white text-slate-500 border border-slate-100'}`}>{filter === 'all' ? 'All' : filter === 'study' ? 'Study' : filter === 'insights' ? 'Insights' : 'For you'}</button>)}
                          </div>
                          <button onClick={() => setReadNotificationIds(notificationItems.map((item) => item.id))} className="text-[10px] font-bold text-sky-700 whitespace-nowrap">Mark all read</button>
                        </div>
                      </div>
                      <div className="overflow-y-auto overscroll-contain p-3 space-y-2">
                        {notificationItems.filter((item) => notificationFilter === 'all' || item.category === notificationFilter).length ? notificationItems.filter((item) => notificationFilter === 'all' || item.category === notificationFilter).map((item, index) => {
                          const isRead = readNotificationIds.includes(item.id);
                          const Icon = item.icon === 'file' ? FileText : item.icon === 'note' ? Layers : item.icon === 'question' ? MessageCircle : Sparkles;
                          return <motion.article key={item.id} layout={!isMobilePerformanceMode} initial={isMobilePerformanceMode ? { opacity: 0, y: 3 } : { opacity: 0, y: 10, scale: 0.99 }} animate={isMobilePerformanceMode ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, scale: 1 }} exit={isMobilePerformanceMode ? { opacity: 0 } : { opacity: 0, y: -5, scale: 0.99 }} whileHover={isMobilePerformanceMode ? undefined : { y: -2, scale: 1.005 }} transition={{ duration: isMobilePerformanceMode ? 0.12 : 0.22, delay: isMobilePerformanceMode ? 0 : Math.min(index * 0.035, 0.21), ease: [0.22, 1, 0.36, 1] }} className={`kv-notification-card rounded-xl border p-3 shadow-[0_2px_10px_rgba(14,165,233,0.035)] ${isRead ? 'border-slate-100 bg-white hover:border-sky-100 hover:shadow-[0_6px_18px_rgba(14,165,233,0.08)]' : 'border-sky-100 bg-gradient-to-br from-sky-50/90 to-white hover:border-sky-200'}`}>
                            <div className="flex gap-2.5">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.icon === 'file' ? 'bg-sky-100 text-sky-700' : item.icon === 'note' ? 'bg-emerald-100 text-emerald-700' : item.icon === 'question' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}><Icon className="w-4 h-4" /></div>
                              <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><h3 className="text-xs font-extrabold text-slate-800">{item.title}</h3>{!isRead && <span className="w-2 h-2 rounded-full bg-sky-500 mt-1 shrink-0" />}</div><p className="text-[11px] leading-relaxed text-slate-600 mt-1 break-words">{item.body}</p><p className="text-[9px] text-slate-400 mt-1.5">{item.date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p></div>
                            </div>
                          </motion.article>;
                        }) : <div className="py-10 px-4 text-center"><div className="mx-auto w-10 h-10 rounded-full bg-sky-50 flex items-center justify-center text-sky-500"><Bell className="w-5 h-5" /></div><p className="text-sm font-bold text-slate-700 mt-3">You're all caught up</p><p className="text-xs text-slate-400 mt-1">Your study activity and useful updates will appear here.</p></div>}
                      </div>
                      <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between"><span className="text-[9px] text-slate-400">Only activity from your Knowva account</span><button onClick={() => setReadNotificationIds(notificationItems.map((item) => item.id))} className="text-[10px] font-bold text-sky-700">Done</button></div>
                    </motion.section>
                  </>
                  )}
            </AnimatePresence>
  );

  // The primary areas including Revision
  const navItems = [
    { id: 'home' as TabType, label: 'Home', icon: Home },
    { id: 'ask' as TabType, label: 'Ask', icon: MessageSquare },
    { id: 'viva' as TabType, label: 'Viva', icon: Mic },
    { id: 'revision' as TabType, label: 'Revision', icon: Brain },
    { id: 'progress' as TabType, label: 'Progress', icon: BarChart2 },
    { id: 'notes' as TabType, label: 'Notes', icon: BookOpen },
  ];

  return (
    <>
      {/* COMPACT APP TOP HEADER */}
      <header id="app-header" className="w-full bg-white/95 backdrop-blur-md border-b border-sky-100/80 sticky top-0 z-40 px-4 py-3 flex items-center justify-between shadow-[0_2px_12px_rgba(14,165,233,0.02)]">
        
        {/* Branding */}
        <button 
          onClick={() => onTabChange('home')}
          className="flex items-center gap-1.5 cursor-pointer text-left focus:outline-none group"
        >
          <motion.div
            initial={{ rotateX: -12, rotateY: 8, scale: 0.9, opacity: 0 }}
            animate={{ rotateX: 0, rotateY: 0, scale: 1, opacity: 1 }}
            whileHover={{ rotateX: -8, rotateY: 8, scale: 1.06, y: -2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 280, damping: 16 }}
            style={{ transformPerspective: 700 }}
            className="relative h-10 w-10 rounded-[14px] overflow-hidden bg-white border border-sky-100 shadow-[0_5px_14px_rgba(22,119,210,0.14)]"
          >
            <img src="/knowva-mark.svg" alt="Knowva logo" className="h-full w-full object-cover" />
          </motion.div>
          <div className="relative">
            <motion.div
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12, duration: 0.35 }}
              className="flex items-center gap-1"
            >
              <span className="text-[17px] font-black tracking-[-0.045em] text-[#123B83]">
                Knowva
              </span>
              <motion.span
                animate={{ scale: 1, opacity: 0.9 }}
                transition={{ duration: 0.2 }}
                className="w-1.5 h-1.5 bg-amber-400 rounded-full shadow-[0_0_8px_rgba(251,191,36,0.65)]"
              />
            </motion.div>
            <motion.span
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.4 }}
              className="text-[8px] text-sky-600 font-extrabold tracking-[0.14em] block leading-none uppercase drop-shadow-[0_1px_2px_rgba(14,165,233,0.14)]"
            >
              LEARN. PRACTICE. EXCEL.
            </motion.span>
          </div>
        </button>

        {/* Desktop navigation — retains the shared sliding active-tab motion */}
        <nav className="hidden items-center gap-1 rounded-2xl border border-sky-100 bg-sky-50/70 p-1.5">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-[11px] font-bold transition-colors ${isActive ? 'text-white' : 'text-slate-500 hover:text-sky-700'}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeTabIndicatorDesktop"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#1677D2] via-[#258DE5] to-[#55B6F2] shadow-[0_5px_14px_rgba(22,119,210,0.20)]"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  />
                )}
                <IconComponent className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </nav>

        {/* Action icons / Doc count */}
        <div className="flex items-center gap-2">
          {/* Quick Notification Bell */}
          <div className="relative">
            <motion.button
              onClick={() => setIsNotificationsOpen((open) => !open)}
              whileHover={{ y: -2, scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
              className="relative p-1.5 bg-gradient-to-br from-sky-500 via-blue-600 to-cyan-500 text-white rounded-xl flex items-center justify-center cursor-pointer shrink-0 shadow-[0_6px_14px_rgba(14,165,233,0.28)] border border-sky-400/60"
              title="Notifications"
              aria-label="Open notifications"
              aria-expanded={isNotificationsOpen}
            >
              <Bell className="h-3.5 w-3.5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.18)]" />
              {unreadNotificationCount > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 border-2 border-white text-white text-[9px] font-black flex items-center justify-center">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>}
            </motion.button>
            {!isMobilePerformanceMode && notificationPanel}

          </div>



          {/* Avatar Profile Trigger */}
          <motion.button
            id="profile-avatar-button"
            onClick={() => onTabChange('profile')}
            whileHover={{ y: -2, scale: 1.08, rotate: -3 }}
            whileTap={{ scale: 0.92, rotate: 2 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            style={{ transformPerspective: 600 }}
            className="p-2 bg-gradient-to-br from-sky-500 via-blue-600 to-cyan-500 text-white rounded-xl flex items-center justify-center cursor-pointer shrink-0 shadow-[0_6px_14px_rgba(14,165,233,0.28)] border border-sky-400/60"
            title="My Profile"
            aria-label="Open my profile"
          >
            <UserIcon className="h-3.5 w-3.5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.18)]" />
          </motion.button>
        </div>
      </header>

      {isMobilePerformanceMode && typeof document !== 'undefined' && createPortal(notificationPanel, document.body)}

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <nav id="mobile-bottom-nav" className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-8px_30px_rgba(14,165,233,0.06)] px-2 z-40">
        <div className="flex justify-around items-center h-16 max-w-3xl mx-auto">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;

            return (
              <motion.button
                key={item.id}
                id={`mobile-nav-tab-${item.id}`}
                onClick={() => onTabChange(item.id)}
                whileHover={isMobilePerformanceMode ? undefined : { y: -2, scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 420, damping: 20 }}
                className="relative flex flex-col items-center justify-center flex-1 max-w-28 h-12 gap-0.5 text-center cursor-pointer focus:outline-none"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabIndicatorMobile"
                    initial={isMobilePerformanceMode ? { opacity: 0.95, scale: 1 } : { opacity: 0, scale: 0.82, rotateX: -8 }}
                    animate={{ opacity: 1, scale: 1, rotateX: 0 }}
                    transition={{ type: "spring", stiffness: 340, damping: 26, mass: 0.85 }}
                    className="absolute w-12 h-11 rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-cyan-500 border border-sky-300/80 shadow-[0_7px_18px_rgba(14,165,233,0.28)] -z-10"
                    style={{ transformPerspective: 700 }}
                  >
                    <motion.div
                      animate={{ x: 0, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="absolute -right-2 -top-2 h-8 w-8 rounded-full bg-cyan-200/25 blur-lg pointer-events-none"
                    />
                  </motion.div>
                )}
                <motion.div
                  animate={{ y: 0, rotateX: 0 }}
                  transition={{ type: "spring", stiffness: 360, damping: 25, mass: 0.8 }}
                  style={{ transformPerspective: 700 }}
                  className={`relative z-10 transition-colors duration-200 ${
                    isActive ? 'text-white drop-shadow-[0_2px_3px_rgba(255,255,255,0.30)]' : 'text-slate-400 group-hover:text-sky-500'
                  }`}
                >
                  <IconComponent className="h-4.5 w-4.5" />
                </motion.div>
                <span className={`relative z-10 text-[9px] tracking-wide font-bold transition-colors duration-200 ${
                  isActive ? 'text-white font-extrabold drop-shadow-[0_1px_2px_rgba(0,0,0,0.10)]' : 'text-slate-500'
                }`}>
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
