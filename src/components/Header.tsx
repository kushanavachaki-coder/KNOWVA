/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { 
  Home,
  MessageSquare, 
  Mic, 
  BarChart2, 
  BookOpen, 
  Bell,
  User as UserIcon,
  Brain
} from 'lucide-react';
import { TabType } from '../types';

interface HeaderProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  materialsCount: number;
}

export default function Header({ activeTab, onTabChange, materialsCount }: HeaderProps) {
  const [isMobilePerformanceMode, setIsMobilePerformanceMode] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobilePerformanceMode(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  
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
          {/* Document count pill */}
          {materialsCount > 0 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-2 py-1 bg-sky-50 border border-sky-100 rounded-full flex items-center gap-1 text-[10px] font-bold text-sky-700 shadow-sm"
            >
              <span>{materialsCount}</span>
            </motion.div>
          )}

          {/* Quick Notification Bell */}
          <motion.button
            onClick={() => onTabChange('settings')}
            whileHover={{ y: -1, scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            animate={{
              boxShadow: [
                "0 0 0 rgba(14,165,233,0)",
                "0 0 12px rgba(14,165,233,0.22)",
                "0 0 0 rgba(14,165,233,0)"
              ]
            }}
            transition={{ boxShadow: { duration: 2.8, repeat: Infinity, ease: "easeInOut" }, default: { type: "spring", stiffness: 360, damping: 20 } }}
            className="relative rounded-xl p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50/70 transition-colors cursor-pointer"
            title="Notification Hub"
            aria-label="Open notifications"
          >
            <Bell className="h-4 w-4" />
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl border border-sky-300/50"
              animate={{ opacity: [0, 0.65, 0], scale: [0.82, 1.18, 1.18] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
            />
          </motion.button>



          {/* Avatar Profile Trigger */}
          <motion.button
            id="profile-avatar-button"
            onClick={() => onTabChange('profile')}
            whileHover={{ scale: 1.1, y: -1 }}
            whileTap={{ scale: 0.92 }}
            animate={{
              boxShadow: activeTab === 'profile' || activeTab === 'settings'
                ? ["0 0 0 3px rgba(14,165,233,0.14)", "0 0 15px 4px rgba(14,165,233,0.38)", "0 0 0 3px rgba(14,165,233,0.14)"]
                : ["0 0 0 rgba(14,165,233,0)", "0 0 10px rgba(14,165,233,0.24)", "0 0 0 rgba(14,165,233,0)"]
            }}
            transition={{ boxShadow: { duration: 2.6, repeat: Infinity, ease: "easeInOut" }, default: { type: "spring", stiffness: 380, damping: 20 } }}
            className={`relative h-8 w-8 rounded-full bg-white border flex items-center justify-center transition-colors cursor-pointer focus:outline-none overflow-visible ${
              activeTab === 'profile' || activeTab === 'settings'
                ? 'border-sky-500 text-sky-600'
                : 'border-sky-200 text-slate-500 hover:border-sky-400 hover:text-sky-600'
            }`}
            title="My Profile"
            aria-label="Open my profile"
          >
            <motion.span
              initial={false}
              animate={{ scale: [1, 1.08, 1], rotate: [0, 4, 0, -4, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              className="flex items-center justify-center"
            >
              <UserIcon className="h-4 w-4" />
            </motion.span>
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full border border-sky-300/60"
              animate={{ opacity: [0, 0.7, 0], scale: [0.86, 1.2, 1.2] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
            />
          </motion.button>
        </div>
      </header>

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
