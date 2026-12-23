/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { calculateStudyStreak } from '../utils/streakCalc';
import React from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  MessageSquare, 
  Upload, 
  FileEdit, 
  Mic, 
  Flame,
  ChevronRight,
  BookOpen,
  TrendingUp,
  Target,
  ArrowRight,
  Award,
  BookMarked,
  CheckCircle,
  HelpCircle,
  Clock,
  Brain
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
  
  // Calculate genuine stats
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

  // Stagger animation setups
  const listVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.04
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 25 } }
  };

  return (
    <motion.div
      id="home-dashboard"
      variants={listVariants}
      initial="hidden"
      animate="show"
      className="w-full max-w-md mx-auto space-y-5 pb-24 text-left font-sans"
    >
      {/* Greeting */}
      <motion.div variants={itemVariants} className="flex items-center justify-between px-1 pt-1">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold tracking-[0.14em] text-sky-700 uppercase block mb-1">
            YOUR STUDY SPACE
          </span>
          <h1 className="text-[21px] leading-tight font-bold text-slate-900 tracking-[-0.02em]">
            {getGreeting()}, <span className="text-blue-600">{userName || 'Scholar'}</span>
          </h1>
          <p className="text-[12px] text-slate-500 mt-1">
            Ready to make progress today?
          </p>
        </div>
        <motion.div
          whileHover={{ scale: 1.04 }}
          className="shrink-0 flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700"
        >
          <Flame className="h-4 w-4 fill-amber-400" />
          <span className="text-xs font-bold">{studyStreak} days</span>
        </motion.div>
      </motion.div>

      {/* Compact activity summary */}
      <motion.div variants={itemVariants} className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[11px] font-bold tracking-[0.1em] text-slate-500 uppercase">Study overview</h2>
          <span className="text-[10px] font-medium text-slate-400">Your activity</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-100">
          <div className="text-center px-1">
            <span className="block text-xl font-bold text-slate-900 tabular-nums">{materialsUploadedCount}</span>
            <span className="block text-[10px] font-medium text-slate-500 mt-0.5">Materials</span>
          </div>
          <div className="text-center px-1">
            <span className="block text-xl font-bold text-slate-900 tabular-nums">{questionsAskedCount}</span>
            <span className="block text-[10px] font-medium text-slate-500 mt-0.5">Questions</span>
          </div>
          <div className="text-center px-1">
            <span className="block text-xl font-bold text-slate-900 tabular-nums">{notesCreatedCount}</span>
            <span className="block text-[10px] font-medium text-slate-500 mt-0.5">Study notes</span>
          </div>
        </div>
      </motion.div>

      {/* Continue learning */}
      <motion.div variants={itemVariants} className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[11px] font-bold tracking-[0.1em] text-slate-500 uppercase">Continue learning</h2>
          <button onClick={() => onNavigate('ask')} className="text-[11px] font-semibold text-sky-700 flex items-center gap-1">
            Open library <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('ask')}
          className="w-full flex items-center gap-3 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 to-blue-50/70 p-4 text-left shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="h-11 w-11 shrink-0 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] font-semibold tracking-wide text-sky-700 uppercase">Current study material</span>
            <span className="block truncate text-sm font-bold text-slate-900 mt-0.5">
              {latestMaterial ? latestMaterial.name : "No study material yet"}
            </span>
            <span className="block truncate text-[11px] text-slate-500 mt-1">
              {latestMaterial
                ? `Added ${new Date(latestMaterial.uploadedAt).toLocaleDateString()} · ${latestMaterial.fileSize || 'Pasted text'}`
                : "Upload your notes or a PDF to get started."}
            </span>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-sky-700" />
        </motion.button>
      </motion.div>

      {/* Study tools */}
      <motion.div variants={itemVariants} className="space-y-2.5">
        <div className="px-1">
          <h2 className="text-[11px] font-bold tracking-[0.1em] text-slate-500 uppercase">Study tools</h2>
          <p className="text-[11px] text-slate-400 mt-1">Choose what you want to work on.</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { title: 'Ask Knowva', description: 'Get answers from your material', icon: MessageSquare, action: () => onNavigate('ask'), tone: 'sky' },
            { title: 'Add material', description: 'Upload a PDF or study file', icon: Upload, action: onOpenQuickUpload, tone: 'cyan' },
            { title: 'Create notes', description: 'Make focused study notes', icon: FileEdit, action: onOpenQuickNote, tone: 'blue' },
            { title: 'Practice Viva', description: 'Test your understanding aloud', icon: Mic, action: () => onNavigate('viva'), tone: 'indigo' }
          ].map((tool) => {
            const Icon = tool.icon;
            const toneClasses = {
              sky: 'bg-sky-50 text-sky-700',
              cyan: 'bg-cyan-50 text-cyan-700',
              blue: 'bg-blue-50 text-blue-700',
              indigo: 'bg-indigo-50 text-indigo-700'
            }[tool.tone];
            return (
              <motion.button
                key={tool.title}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={tool.action}
                className="min-h-[112px] rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-sm transition-all hover:border-sky-200 hover:shadow-md"
              >
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${toneClasses}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <span className="block text-[12px] font-bold text-slate-800">{tool.title}</span>
                <span className="mt-1 block text-[10px] leading-relaxed text-slate-500">{tool.description}</span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Smart Revision as a quiet, single-row shortcut */}
      <motion.button
        variants={itemVariants}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => onNavigate('revision')}
        className="w-full flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-left transition-colors hover:bg-blue-50"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <Brain className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-slate-800">Smart Revision</span>
          <span className="block text-[10px] text-slate-500 mt-0.5">Review key concepts from your study material</span>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-blue-700" />
      </motion.button>
    </motion.div>
  );
}
