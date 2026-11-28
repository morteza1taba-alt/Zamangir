import React from 'react';
import { 
  FolderPlus, 
  Play, 
  MoreVertical, 
  Clock, 
  Calendar, 
  Trash2, 
  Edit2 
} from 'lucide-react';
import { formatMinutesHuman, toPersianDigits, getDayRange } from '../utils/jalali';

export default function ProjectCards({
  projects,
  entries,
  activeTimer,
  onStartTimer,
  onEditProject,
  onDeleteProject,
  onOpenNewProjectModal
}) {
  const { start: todayStart, end: todayEnd } = getDayRange(new Date());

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

  // Grand total today across all projects
  const totalTodayAll = entries.reduce((acc, entry) => {
    const entryDate = new Date(entry.startTime || entry.createdAt);
    if (entryDate >= todayStart && entryDate <= todayEnd) {
      return acc + (Number(entry.durationMinutes) || 0);
    }
    return acc;
  }, 0);

  return (
    <div className="space-y-6">
      
      {/* Top Section Summary & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <span>پروژه‌ها و کارها</span>
            <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-0.5 rounded-full border border-slate-700">
              {toPersianDigits(projects.length)} پروژه
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            مجموع زمان ثبت‌شده امروز شما: <strong className="text-emerald-400 font-semibold">{formatMinutesHuman(totalTodayAll)}</strong>
          </p>
        </div>

        <button
          onClick={onOpenNewProjectModal}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
        >
          <FolderPlus className="w-4 h-4" />
          <span>پروژه جدید</span>
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => {
          const { todayMins, totalMins } = getProjectStats(project.id);
          const isCurrentActive = activeTimer?.projectId === project.id;

          return (
            <div
              key={project.id}
              className={`group bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 relative overflow-hidden ${
                isCurrentActive
                  ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg shadow-emerald-500/10'
                  : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900/90'
              }`}
            >
              {/* Colored side indicator */}
              <div 
                className="absolute top-0 right-0 w-1.5 h-full"
                style={{ backgroundColor: project.color || '#10b981' }}
              />

              {/* Card Header */}
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-3.5 h-3.5 rounded-full shadow-sm"
                      style={{ backgroundColor: project.color || '#10b981' }}
                    />
                    <h3 className="font-bold text-slate-100 text-base group-hover:text-emerald-400 transition-colors">
                      {project.title}
                    </h3>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onEditProject(project)}
                      className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                      title="ویرایش پروژه"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteProject(project.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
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

                {/* Quick Start Timer button */}
                <button
                  onClick={() => onStartTimer(project.id)}
                  disabled={isCurrentActive}
                  className={`w-full mt-3 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                    isCurrentActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                      : 'bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-200 active:scale-[0.98]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isCurrentActive ? 'تایمر در حال اجراست' : 'شروع تایمر این پروژه'}</span>
                </button>
              </div>

            </div>
          );
        })}

        {/* Empty state or Add New card */}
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
