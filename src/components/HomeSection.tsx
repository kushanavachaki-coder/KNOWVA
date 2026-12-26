/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { calculateStudyStreak } from '../utils/streakCalc';
import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  MessageSquare,
  Upload,
  FileEdit,
  Mic,
  Flame,
  ChevronRight,
  BookOpen,
  ArrowUpRight,
  Brain,
  Layers,
  NotebookPen
} from 'lucide-react';
import { TabType, StudyMaterial, StudyNote } from '../types';

interface HomeSectionProps {
  userName: string;
  materials: StudyMaterial[];
  savedStudyNotes: StudyNote[];
  messages: any[];
  onNavigate: (tab: TabType) => void;
  onOpenQuickUpload: () => void;
  onOpenQuickNote: () => void;
}

export default function HomeSection({
  userName,
  materials,
  savedStudyNotes,
  messages,
  onNavigate,
  onOpenQuickUpload,
  onOpenQuickNote
}: HomeSectionProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const questionsAskedCount = messages.filter(m => m.sender === 'user').length;
  const notesCreatedCount = savedStudyNotes.length;
  const materialsUploadedCount = materials.length;
  const studyStreak = calculateStudyStreak(messages, savedStudyNotes, materials);
  const latestMaterial = materials.length > 0 ? materials[materials.length - 1] : null;

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const listVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: isMobile ? 0.045 : 0.055, delayChildren: isMobile ? 0.025 : 0 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: isMobile ? 245 : 280, damping: isMobile ? 23 : 24, mass: 0.85 } }
  };
  const welcomeVariants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 280, damping: 24 } }
  };

  return (
    <motion.div
      id="home-dashboard"
      variants={listVariants}
      initial="hidden"
      animate="show"
      className="w-full max-w-md lg:max-w-2xl mx-auto space-y-5 pb-24 text-left font-sans"
    >
      {/* Branded welcome panel */}
      <motion.section
        variants={welcomeVariants}
        className="home-welcome-banner relative isolate overflow-hidden rounded-[26px] bg-gradient-to-br from-[#1677D2] via-[#258DE5] to-[#55B6F2] px-5 pb-5 pt-5 text-white shadow-lg shadow-sky-200/60"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full border border-white/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-1 -top-5 h-32 w-32 rounded-full border border-white/15" />
        <div aria-hidden="true" className="home-welcome-glow pointer-events-none absolute right-8 top-8 h-16 w-16 rounded-full bg-white/10 blur-[1px]" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.15em] text-sky-100">
              <img src="/knowva-mark.svg" alt="" className="h-4 w-4 rounded-md bg-white/90 object-cover" />
              LEARN. PRACTICE. EXCEL.
            </div>
            <h1 className="text-[25px] leading-[1.15] sm:text-[27px] font-extrabold tracking-[-0.035em]">
              {getGreeting()},<br />
              <span className="text-white">{userName || 'Scholar'}.</span>
            </h1>
            <p className="mt-2 max-w-[240px] text-[12px] leading-relaxed text-sky-50/90">
              A little progress today adds up to big results.
            </p>
          </div>
          <motion.div
            whileHover={{ rotate: [-4, 5, 0], scale: 1.05 }}
            animate={isMobile ? { y: [0, -3, 0], rotate: [0, 1, -1, 0] } : undefined}
            transition={isMobile ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : undefined}
            className="home-streak-card relative mt-1 flex shrink-0 flex-col items-center rounded-2xl border border-white/25 bg-white/20 px-3 py-2.5 backdrop-blur-sm shadow-[0_5px_18px_rgba(255,255,255,0.18)]"
          >
            <Flame className="mb-1 h-5 w-5 fill-amber-300 text-amber-100" />
            <span className="text-xl leading-none font-extrabold tabular-nums">{studyStreak}</span>
            <span className="mt-1 text-[10px] font-semibold text-sky-50">DAY STREAK</span>
          </motion.div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/20 pt-3.5">
          <div>
            <span className="block text-[20px] leading-none font-extrabold tabular-nums">{materialsUploadedCount}</span>
            <span className="mt-1 block text-[10px] font-medium text-sky-100">Materials</span>
          </div>
          <div className="border-l border-white/20 pl-3">
            <span className="block text-[20px] leading-none font-extrabold tabular-nums">{questionsAskedCount}</span>
            <span className="mt-1 block text-[10px] font-medium text-sky-100">Questions</span>
          </div>
          <div className="border-l border-white/20 pl-3">
            <span className="block text-[20px] leading-none font-extrabold tabular-nums">{notesCreatedCount}</span>
            <span className="mt-1 block text-[10px] font-medium text-sky-100">Study notes</span>
          </div>
        </div>
      </motion.section>

      {/* Resume studying */}
      <motion.section variants={itemVariants} className="space-y-2.5">
        <div className="flex items-end justify-between px-1">
          <div>
            <span className="text-[10px] font-bold tracking-[0.14em] text-sky-700 uppercase">Pick up where you left off</span>
            <h2 className="mt-0.5 text-[18px] font-extrabold tracking-tight text-slate-900">Continue learning</h2>
          </div>
          <button onClick={() => onNavigate('ask')} className="mb-0.5 flex items-center gap-0.5 text-[11px] font-bold text-sky-700">
            Library <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.985 }}
          onClick={() => onNavigate('ask')}
          className="group relative w-full overflow-hidden rounded-[22px] border border-sky-200/80 bg-white p-4 text-left shadow-[0_8px_24px_rgba(28,117,190,0.08)] transition-shadow hover:shadow-[0_12px_30px_rgba(28,117,190,0.14)]"
        >
          <div className="absolute inset-y-0 right-0 w-[38%] bg-gradient-to-l from-sky-100/80 to-transparent" />
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full border-[12px] border-sky-100/60" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[17px] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-200">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold tracking-[0.12em] text-sky-700 uppercase">Your latest material</span>
              <span className="mt-1 block truncate text-[15px] font-extrabold text-slate-900">
                {latestMaterial ? latestMaterial.name : 'Start with your first material'}
              </span>
              <span className="mt-1 block truncate text-[11px] text-slate-500">
                {latestMaterial
                  ? `Added ${new Date(latestMaterial.uploadedAt).toLocaleDateString()} · ${latestMaterial.fileSize || 'Pasted text'}`
                  : 'Bring your notes into Knowva and start learning.'}
              </span>
            </div>
            <div className="relative flex shrink-0 items-center gap-1.5 rounded-full bg-sky-600 px-3 py-2 text-[10px] font-bold text-white shadow-sm transition-transform group-hover:translate-x-0.5">
              <span>Continue</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
          </div>
        </motion.button>
      </motion.section>

      {/* Asymmetric tool gallery */}
      <motion.section variants={itemVariants} className="space-y-3">
        <div className="flex items-end justify-between px-1">
          <div>
            <span className="text-[10px] font-bold tracking-[0.14em] text-sky-700 uppercase">Make your next move</span>
            <h2 className="mt-0.5 text-[18px] font-extrabold tracking-tight text-slate-900">Your study toolkit</h2>
          </div>
          <span className="text-[11px] font-medium text-slate-400">04 tools</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => onNavigate('ask')}
            className="group relative col-span-2 flex min-h-[112px] items-center overflow-hidden rounded-[22px] border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-blue-50 p-4 text-left shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="absolute -right-4 -top-8 h-36 w-36 rounded-full bg-sky-100/70" />
            <div className="absolute right-7 top-3 h-24 w-24 rounded-full border border-sky-200/80" />
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[17px] bg-sky-600 text-white shadow-lg shadow-sky-200">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div className="relative ml-3 min-w-0 flex-1">
              <span className="block text-[10px] font-bold tracking-[0.12em] text-sky-700 uppercase">Your AI study partner</span>
              <span className="mt-1 block text-[15px] font-extrabold text-slate-900">Ask Knowva</span>
              <span className="mt-1 block text-[11px] text-slate-500">Understand topics using your own material.</span>
            </div>
            <ArrowUpRight className="relative h-4 w-4 shrink-0 text-sky-700 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            onClick={onOpenQuickUpload}
            className="group min-h-[126px] rounded-[22px] border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-3.5 text-left shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[14px] bg-cyan-500 text-white shadow-md shadow-cyan-100">
              <Upload className="h-[18px] w-[18px]" />
            </div>
            <span className="block text-[13px] font-extrabold text-slate-900">Add material</span>
            <span className="mt-1 block text-[11px] leading-relaxed text-slate-500">Upload notes and PDFs</span>
            <ArrowUpRight className="mt-2 h-3.5 w-3.5 text-cyan-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            onClick={onOpenQuickNote}
            className="group min-h-[126px] rounded-[22px] border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-3.5 text-left shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[14px] bg-blue-600 text-white shadow-md shadow-blue-100">
              <FileEdit className="h-[18px] w-[18px]" />
            </div>
            <span className="block text-[13px] font-extrabold text-slate-900">Create notes</span>
            <span className="mt-1 block text-[11px] leading-relaxed text-slate-500">Turn concepts into clear notes</span>
            <ArrowUpRight className="mt-2 h-3.5 w-3.5 text-blue-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => onNavigate('viva')}
            className="group col-span-2 flex min-h-[78px] items-center gap-3 rounded-[22px] border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white px-4 py-3 text-left shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-indigo-600 text-white shadow-md shadow-indigo-100">
              <Mic className="h-[18px] w-[18px]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[13px] font-extrabold text-slate-900">Practice Viva</span>
              <span className="mt-0.5 block text-[11px] text-slate-500">Challenge your understanding with an AI examiner.</span>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-indigo-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </motion.button>
        </div>
      </motion.section>

      {/* Revision feature strip */}
      <motion.button
        variants={itemVariants}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.985 }}
        onClick={() => onNavigate('revision')}
        className="group relative w-full overflow-hidden rounded-[22px] border border-blue-200/80 bg-gradient-to-r from-blue-600 to-sky-600 p-4 text-left text-white shadow-md shadow-blue-200/50"
      >
        <div className="absolute -right-7 -top-10 h-32 w-32 rounded-full border-[14px] border-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-white/15 ring-1 ring-white/20">
            <Brain className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold tracking-[0.12em] text-blue-100 uppercase">Keep knowledge fresh</span>
            <span className="mt-0.5 block text-[15px] font-extrabold">Smart Revision</span>
            <span className="mt-0.5 block text-[11px] text-blue-100">Revisit key concepts and strengthen recall.</span>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-blue-700 transition-transform group-hover:translate-x-0.5">
            <ChevronRight className="h-4 w-4" />
          </div>
        </div>
      </motion.button>
    </motion.div>
  );
}
