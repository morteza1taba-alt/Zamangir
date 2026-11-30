import React, { useState, useEffect } from 'react';
import { 
  FolderPlus, 
  Play, 
  Square,
  Clock, 
  Calendar, 
  Trash2, 
  Edit2,
  PlusCircle,
  GripVertical,
  ChevronRight,
  ChevronLeft,
  Target
} from 'lucide-react';
import { 
  formatMinutesHuman, 
  formatTimer, 
  toPersianDigits, 
  getDayRange 
} from '../utils/jalali';
import { getTargetMinutesForPeriod, hasTimeTarget } from '../utils/targets';

// Subcomponent for running timer inside the active project card
function ActiveCardTimer({ startTime, onStop }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const update = () => {
      const now = Date.now();
      const s = new Date(startTime).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((now - s) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col gap-2">
      {/* Timer badge */}
      <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-medium text-emerald-400">در حال زمان‌گیری:</span>
        </div>
        <span className="font-mono text-base font-bold text-emerald-400 tracking-wider">
          {toPersianDigits(formatTimer(elapsedSeconds))}
        </span>
      </div>

      {/* Stop button */}
      <button
        onClick={onStop}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/20 active:scale-[0.98] transition-all"
      >
        <Square className="w-3.5 h-3.5 fill-current" />
        <span>پایان و ثبت کار</span>
      </button>
    </div>
  );
}

export default function ProjectCards({
  projects,
  entries,
  activeTimer,
  onStartTimer,
  onRequestStopTimer,
  onOpenManualEntry,
  onEditProject,
  onEditProjectTarget,
  onDeleteProject,
  onOpenNewProjectModal,
  onReorderProjects
}) {
  const { start: todayStart, end: todayEnd } = getDayRange(new Date());

  // Drag and drop state
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  // Quick 1-click move button (works great on mobile and desktop)
  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    const reordered = [...projects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    onReorderProjects?.(reordered);
  };

  // HTML5 Drag and Drop handlers (for desktop mouse)
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    const reordered = [...projects];
    const [moved] = reordered.splice(draggedIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    onReorderProjects?.(reordered);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Touch drag handlers (for mobile touchscreens)
  const handleTouchStart = (index) => {
    setDraggedIndex(index);
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const cardEl = el?.closest('[data-project-index]');
    if (cardEl) {
      const idx = parseInt(cardEl.getAttribute('data-project-index'), 10);
      if (!isNaN(idx) && idx !== dragOverIndex) {
        setDragOverIndex(idx);
      }
    }
  };

  const handleTouchEnd = () => {
    if (draggedIndex !== null && dragOverIndex !== null && draggedIndex !== dragOverIndex) {
      const reordered = [...projects];
      const [moved] = reordered.splice(draggedIndex, 1);
      reordered.splice(dragOverIndex, 0, moved);
      onReorderProjects?.(reordered);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Calculate today's minutes and total minutes for a project
  const getProjectStats = (projectId) => {
    let todayMins = 0;
    let totalMins = 0;

    for (const entry of entries) {
      if (entry.projectId !== projectId) continue;
      const mins = Number(entry.durationMinutes) || 0;
      totalMins += mins;

      const entryDate = new Date(entry.startTime || entry.createdAt);
      if (entryDate >= todayStart && entryDate <= todayEnd) {
        todayMins += mins;
      }
    }

    return { todayMins, totalMins };
  };

  return (
    <div className="space-y-6">
      
      {/* Projects Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project, index) => {
          const { todayMins, totalMins } = getProjectStats(project.id);
          const todayTarget = getTargetMinutesForPeriod(project, 'daily', new Date());
          const isCurrentActive = activeTimer?.projectId === project.id;
          const isDragging = draggedIndex === index;
          const isDragOver = dragOverIndex === index && draggedIndex !== index;

          return (
            <div
              key={project.id}
              data-project-index={index}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              className={`group bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 relative overflow-hidden ${
                isDragging
                  ? 'opacity-40 scale-95 border-emerald-500/50 shadow-inner'
                  : isDragOver
                  ? 'border-emerald-400 ring-2 ring-emerald-400/50 scale-[1.02] shadow-xl bg-slate-800/90'
                  : isCurrentActive
                  ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg shadow-emerald-500/10'
                  : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900/90'
              }`}
            >
              {/* Colored side indicator */}
              <div 
                className="absolute top-0 right-0 w-1.5 h-full"
                style={{ backgroundColor: project.color || '#10b981' }}
              />

              {/* Card Header & Description */}
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span 
                      className="w-3.5 h-3.5 rounded-full shadow-sm flex-shrink-0"
                      style={{ backgroundColor: project.color || '#10b981' }}
                    />
                    <h3 className="font-bold text-slate-100 text-base group-hover:text-emerald-400 transition-colors truncate">
                      {project.title}
                    </h3>
                  </div>

                  {/* Actions & Reordering Controls */}
                  <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                    {/* Move right (earlier in list) */}
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0}
                      className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 disabled:opacity-20 disabled:hover:text-slate-400 disabled:hover:bg-transparent rounded-lg transition-colors"
                      title="انتقال به قبلی"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    {/* Move left (later in list) */}
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === projects.length - 1}
                      className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 disabled:opacity-20 disabled:hover:text-slate-400 disabled:hover:bg-transparent rounded-lg transition-colors"
                      title="انتقال به بعدی"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>

                    {/* Drag Handle (desktop mouse drag & mobile touch drag) */}
                    <div
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragEnd={handleDragEnd}
                      onTouchStart={() => handleTouchStart(index)}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg cursor-grab active:cursor-grabbing transition-colors touch-none"
                      title="کشیدن و جابجایی کارت"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </div>

                    {/* Set/Edit Time Target */}
                    <button
                      type="button"
                      onClick={() => onEditProjectTarget?.(project)}
                      className={`p-1 rounded-lg transition-colors ${
                        hasTimeTarget(project.timeTarget)
                          ? 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10'
                          : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-800'
                      }`}
                      title="تنظیم زمان مورد نیاز"
                    >
                      <Target className="w-3.5 h-3.5" />
                    </button>

                    {/* Edit */}
                    <button
                      type="button"
                      onClick={() => onEditProject(project)}
                      className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                      title="ویرایش پروژه"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => onDeleteProject(project.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                      title="حذف پروژه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {project.description && (
                  <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                    {project.description}
                  </p>
                )}
              </div>

              {/* Time stats */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>امروز:</span>
                  </span>
                  <span className="font-semibold text-slate-200">
                    {formatMinutesHuman(todayMins)}
                    {todayTarget !== null && (
                      <span className="text-slate-500 font-normal mr-1">
                        / {formatMinutesHuman(todayTarget)}
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>مجموع کل:</span>
                  </span>
                  <span className="text-slate-400">
                    {formatMinutesHuman(totalMins)}
                  </span>
                </div>

                {/* Clickable Required Time / Target row */}
                <button
                  type="button"
                  onClick={() => onEditProjectTarget?.(project)}
                  className="w-full flex items-center justify-between text-xs py-1 px-2 -mx-2 rounded-lg hover:bg-slate-800/70 transition-colors group/target text-right"
                  title="تنظیم یا ویرایش زمان مورد نیاز"
                >
                  <span className="text-slate-500 group-hover/target:text-slate-300 flex items-center gap-1.5 transition-colors">
                    <Target className="w-3.5 h-3.5 text-amber-400/80" />
                    <span>زمان مورد نیاز:</span>
                  </span>
                  {hasTimeTarget(project.timeTarget) ? (
                    <span className="text-amber-300/90 group-hover/target:text-amber-200 font-medium">
                      {project.timeTarget.type === 'daily' && `${formatMinutesHuman(todayTarget ?? 0)} (امروز)`}
                      {project.timeTarget.type === 'weekly' && `${formatMinutesHuman(project.timeTarget.weeklyMinutes)} (هفتگی)`}
                      {project.timeTarget.type === 'monthly' && `${formatMinutesHuman(project.timeTarget.monthlyMinutes)} (ماهانه)`}
                    </span>
                  ) : (
                    <span className="text-emerald-400/80 group-hover/target:text-emerald-300 font-medium">
                      + تعیین هدف
                    </span>
                  )}
                </button>

                {/* Bottom Card Controls: Active Timer or Start/Manual buttons */}
                {isCurrentActive ? (
                  <ActiveCardTimer
                    startTime={activeTimer.startTime}
                    onStop={onRequestStopTimer}
                  />
                ) : (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center gap-2">
                    {/* Start timer button */}
                    <button
                      onClick={() => onStartTimer(project.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-600/90 hover:bg-emerald-500 text-white shadow-sm active:scale-[0.98] transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>شروع تایمر</span>
                    </button>

                    {/* Manual entry button */}
                    <button
                      onClick={() => onOpenManualEntry(project.id)}
                      title="ثبت دستی زمان برای این پروژه"
                      className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 active:scale-[0.98] transition-all"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span>ثبت دستی</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          );
        })}

        {/* Add New Project card at the end of the list */}
        <button
          onClick={onOpenNewProjectModal}
          className="border-2 border-dashed border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/60 rounded-2xl p-6 flex flex-col items-center justify-center text-center transition-all group min-h-[190px]"
        >
          <div className="w-12 h-12 rounded-2xl bg-slate-800 group-hover:bg-emerald-500/20 flex items-center justify-center mb-3 transition-colors">
            <FolderPlus className="w-6 h-6 text-slate-400 group-hover:text-emerald-400 transition-colors" />
          </div>
          <span className="font-semibold text-sm text-slate-300 group-hover:text-white mb-1">
            تعریف پروژه تازه
          </span>
          <span className="text-xs text-slate-500">
            برای ثبت کارهای جدید کلیک کنید
          </span>
        </button>
      </div>

    </div>
  );
}
