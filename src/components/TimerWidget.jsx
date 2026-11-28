import React, { useState, useEffect } from 'react';
import { Play, Square, PlusCircle, Edit3, Folder, Tag } from 'lucide-react';
import { formatTimer, toPersianDigits } from '../utils/jalali';

export default function TimerWidget({
  projects,
  activeTimer,
  onStartTimer,
  onStopTimer,
  onOpenManualEntry,
  selectedProjectId,
  setSelectedProjectId
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerNote, setTimerNote] = useState('');

  // Sync elapsed seconds from activeTimer.startTime
  useEffect(() => {
    if (!activeTimer) {
      setElapsedSeconds(0);
      setTimerNote('');
      return;
    }

    setTimerNote(activeTimer.note || '');
    const updateElapsed = () => {
      const now = Date.now();
      const start = new Date(activeTimer.startTime).getTime();
      const diffSec = Math.max(0, Math.floor((now - start) / 1000));
      setElapsedSeconds(diffSec);
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const activeProject = projects.find(p => p.id === (activeTimer?.projectId || selectedProjectId));

  const handleStart = () => {
    const projId = activeTimer?.projectId || selectedProjectId || (projects[0]?.id);
    if (!projId) return;
    onStartTimer(projId, timerNote);
  };

  const handleStop = () => {
    onStopTimer(timerNote);
    setTimerNote('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
      {/* Background glow when running */}
      {activeTimer && (
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none transition-all duration-700"
          style={{ background: `radial-gradient(circle at 50% 50%, ${activeProject?.color || '#10b981'}, transparent 70%)` }}
        />
      )}

      <div className="flex flex-col md:flex-row items-center justify-between gap-5 relative z-10">
        
        {/* Project Selector & Note */}
        <div className="w-full md:w-auto flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          
          {/* Project dropdown */}
          <div className="relative min-w-[200px]">
            <select
              value={activeTimer ? activeTimer.projectId : selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              disabled={!!activeTimer}
              className="w-full bg-slate-800/90 text-slate-100 text-sm font-medium rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500 transition-colors disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {projects.length === 0 && <option value="">ابتدا یک پروژه بسازید</option>}
              {projects.map(proj => (
                <option key={proj.id} value={proj.id}>
                  {proj.title}
                </option>
              ))}
            </select>
          </div>

          {/* Note Input */}
          <div className="flex-1">
            <input
              type="text"
              placeholder="در حال انجام چه کاری هستید؟ (اختیاری)"
              value={timerNote}
              onChange={(e) => setTimerNote(e.target.value)}
              className="w-full bg-slate-800/50 text-slate-100 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700/80 focus:outline-none focus:border-emerald-500 placeholder:text-slate-500 transition-colors"
            />
          </div>
        </div>

        {/* Timer Display & Action Buttons */}
        <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
          
          {/* Digital Clock */}
          <div className="flex items-center gap-2">
            {activeTimer && (
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            )}
            <span className={`text-3xl sm:text-4xl font-mono font-bold tracking-wider ${
              activeTimer ? 'text-emerald-400' : 'text-slate-400'
            }`}>
              {toPersianDigits(formatTimer(elapsedSeconds))}
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {activeTimer ? (
              <button
                onClick={handleStop}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-sm shadow-lg shadow-rose-600/30 active:scale-95 transition-all"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>پایان و ثبت</span>
              </button>
            ) : (
              <button
                onClick={handleStart}
                disabled={projects.length === 0}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>شروع تایمر</span>
              </button>
            )}

            {/* Manual entry toggle button */}
            <button
              onClick={onOpenManualEntry}
              title="ثبت دستی دقیقه / ساعت"
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs sm:text-sm font-medium transition-all active:scale-95"
            >
              <Edit3 className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">ثبت دستی</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
