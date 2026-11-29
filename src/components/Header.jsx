import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  RotateCw, 
  FolderKanban, 
  BarChart3, 
  Settings, 
  CheckCircle2, 
  AlertCircle,
  Square 
} from 'lucide-react';
import { formatJalaliFull, formatTimer, toPersianDigits } from '../utils/jalali';

export default function Header({ 
  activeTab, 
  setActiveTab, 
  onSync, 
  isSyncing, 
  syncStatus, 
  settings,
  activeTimer,
  projects,
  onRequestStopTimer
}) {
  const todayStr = formatJalaliFull(new Date());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Live timer interval for active timer in header
  useEffect(() => {
    if (!activeTimer) {
      setElapsedSeconds(0);
      return;
    }

    const update = () => {
      const now = Date.now();
      const start = new Date(activeTimer.startTime).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((now - start) / 1000)));
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const activeProject = projects?.find(p => p.id === activeTimer?.projectId);

  const getSyncBadge = () => {
    if (isSyncing) {
      return (
        <span className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/20">
          <RotateCw className="w-3.5 h-3.5 animate-spin" />
          <span>در حال همگام‌سازی...</span>
        </span>
      );
    }
    if (settings.lastSync) {
      return (
        <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>سینک شده</span>
        </span>
      );
    }
    return (
      <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full border border-slate-700">
        <AlertCircle className="w-3.5 h-3.5" />
        <span>آفلاین / بدون سینک</span>
      </span>
    );
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          
          {/* Brand & Date */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
              <Clock className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-100 tracking-tight">زمانگیر</h1>
                {getSyncBadge()}
              </div>
              <p className="text-xs text-slate-400">{todayStr}</p>
            </div>
          </div>

          {/* Active Timer mini-widget (visible anywhere across the app) */}
          {activeTimer && activeProject && (
            <div className="flex items-center gap-2 sm:gap-3 bg-slate-800/90 border border-emerald-500/30 rounded-xl px-2.5 sm:px-3 py-1.5 shadow-md shadow-emerald-500/10">
              <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              
              <div className="hidden xs:flex items-center gap-1.5 max-w-[110px] sm:max-w-[160px] truncate">
                <span 
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: activeProject.color || '#10b981' }}
                />
                <span className="text-xs font-semibold text-slate-200 truncate">
                  {activeProject.title}
                </span>
              </div>

              <span className="font-mono text-xs sm:text-sm font-bold text-emerald-400">
                {toPersianDigits(formatTimer(elapsedSeconds))}
              </span>

              <button
                onClick={onRequestStopTimer}
                title="پایان و ثبت زمان کار"
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-medium transition-all active:scale-95"
              >
                <Square className="w-2.5 h-2.5 fill-current" />
                <span className="hidden sm:inline">پایان</span>
              </button>
            </div>
          )}

          {/* Quick Sync Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={onSync}
              disabled={isSyncing}
              title="همگام‌سازی با گیت‌هاب"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 transition-all active:scale-95 disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
              <span className="hidden md:inline">همگام‌سازی</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-800/60 overflow-x-auto">
          <button
            onClick={() => setActiveTab('projects')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
              activeTab === 'projects'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FolderKanban className="w-4 h-4" />
            <span>پروژه‌ها</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
              activeTab === 'reports'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>گزارش‌ها (روز، هفته، ماه)</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
              activeTab === 'settings'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>تنظیمات و سینک گیت‌هاب</span>
          </button>
        </nav>

      </div>
    </header>
  );
}
