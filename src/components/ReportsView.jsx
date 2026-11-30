import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Calendar as CalendarIcon, 
  Clock, 
  Trash2, 
  Layers, 
  TrendingUp,
  ArrowUpDown 
} from 'lucide-react';
import { 
  formatJalaliFull, 
  formatMinutesHuman, 
  formatHoursDecimal, 
  formatTimeOnly,
  getEntryTimestamp,
  toPersianDigits,
  getDayRange,
  getWeekRange,
  getMonthRange
} from '../utils/jalali';
import { getTargetMinutesForPeriod } from '../utils/targets';

// Subcomponent for each log row with inline note editing
function EntryLogRow({ entry, project, onDelete, onUpdateNote }) {
  const [note, setNote] = useState(entry.note || '');

  useEffect(() => {
    setNote(entry.note || '');
  }, [entry.note]);

  const handleBlur = () => {
    if (note.trim() !== (entry.note || '').trim()) {
      onUpdateNote(entry.id, note.trim());
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.target.blur();
    }
  };

  // Determine timestamp using safe unified helper
  const timestamp = getEntryTimestamp(entry);
  const targetTime = new Date(timestamp);
  const dateObj = new Date(entry.startTime || entry.createdAt || timestamp);

  return (
    <div className="py-2.5 px-2 flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-4 group hover:bg-slate-800/30 rounded-xl transition-colors">
      
      {/* Top section on mobile / Start section on desktop */}
      <div className="flex items-center justify-between gap-3 min-w-0 md:shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span 
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: project.color }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-xs sm:text-sm text-slate-200 truncate max-w-[150px] sm:max-w-[220px]">
                {project.title}
              </span>
              {entry.manual && (
                <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded border border-slate-700">
                  دستی
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap font-mono">
              {formatJalaliFull(dateObj)} • ساعت {formatTimeOnly(targetTime)}
            </p>
          </div>
        </div>

        {/* Mobile only: Duration & Delete on the top line */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-emerald-400 font-mono whitespace-nowrap">
            {formatMinutesHuman(entry.durationMinutes)}
          </span>
          <button
            onClick={() => onDelete(entry.id)}
            className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
            title="حذف این رکورد"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Note input field:
          On mobile: takes full width on its own second line.
          On desktop: takes flexible middle space in the same line.
      */}
      <div className="w-full md:flex-1 md:max-w-md md:mx-2 pr-5 md:pr-0">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="شرح کار (اختیاری)..."
          className="w-full bg-slate-800/40 hover:bg-slate-800/80 focus:bg-slate-800 text-xs text-slate-200 placeholder:text-slate-600 rounded-lg px-2.5 py-1.5 border border-slate-700/50 focus:border-emerald-500/80 focus:outline-none transition-all"
        />
      </div>

      {/* Desktop only: Duration & Delete at the end of the line */}
      <div className="hidden md:flex items-center gap-3 shrink-0">
        <span className="text-xs sm:text-sm font-bold text-emerald-400 font-mono whitespace-nowrap">
          {formatMinutesHuman(entry.durationMinutes)}
        </span>
        <button
          onClick={() => onDelete(entry.id)}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
          title="حذف این رکورد"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

    </div>
  );
}

export default function ReportsView({ projects, entries, onDeleteEntry, onUpdateEntryNote }) {
  const [period, setPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' | 'asc'

  // Date Navigation
  const navigateDate = (direction) => {
    const next = new Date(currentDate);
    if (period === 'daily') {
      next.setDate(next.getDate() + direction);
    } else if (period === 'weekly') {
      next.setDate(next.getDate() + (direction * 7));
    } else if (period === 'monthly') {
      next.setMonth(next.getMonth() + direction);
    }
    setCurrentDate(next);
  };

  const resetToToday = () => {
    setCurrentDate(new Date());
  };

  // Get active range
  let rangeStart, rangeEnd, rangeTitle, weekDaysInfo = null;
  if (period === 'daily') {
    const r = getDayRange(currentDate);
    rangeStart = r.start;
    rangeEnd = r.end;
    rangeTitle = formatJalaliFull(currentDate);
  } else if (period === 'weekly') {
    const r = getWeekRange(currentDate);
    rangeStart = r.start;
    rangeEnd = r.end;
    weekDaysInfo = r.days;
    rangeTitle = `هفته از ${r.days[0].formatted} تا ${r.days[6].formatted}`;
  } else {
    const r = getMonthRange(currentDate);
    rangeStart = r.start;
    rangeEnd = r.end;
    rangeTitle = r.title;
  }

  // Filter entries in range & sort by timestamp
  const filteredEntries = entries
    .filter((e) => {
      const t = new Date(e.startTime || e.createdAt).getTime();
      return t >= rangeStart.getTime() && t <= rangeEnd.getTime();
    })
    .sort((a, b) => {
      const timeA = getEntryTimestamp(a);
      const timeB = getEntryTimestamp(b);
      const diff = sortOrder === 'desc' ? (timeB - timeA) : (timeA - timeB);
      if (diff !== 0) return diff;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });

  // Calculate project breakdown
  const projectMap = new Map();
  projects.forEach(p => projectMap.set(p.id, p));

  const projectTotals = {};
  let totalPeriodMinutes = 0;

  filteredEntries.forEach((entry) => {
    const mins = Number(entry.durationMinutes) || 0;
    totalPeriodMinutes += mins;
    projectTotals[entry.projectId] = (projectTotals[entry.projectId] || 0) + mins;
  });

  // Collect all project IDs that either have logged time or have a positive target for this period
  const breakdownIds = new Set(Object.keys(projectTotals));
  let totalTargetMinutes = 0;

  projects.forEach((p) => {
    const t = getTargetMinutesForPeriod(p, period, currentDate);
    if (t !== null && t > 0) {
      totalTargetMinutes += t;
      breakdownIds.add(p.id);
    }
  });

  const activeProjectsCount = Object.keys(projectTotals).length;

  const projectBreakdown = Array.from(breakdownIds).map((projId) => {
    const mins = projectTotals[projId] || 0;
    const proj = projectMap.get(projId) || { title: 'پروژه حذف‌شده', color: '#64748b' };
    const targetMinutes = projectMap.has(projId)
      ? getTargetMinutesForPeriod(proj, period, currentDate)
      : null;
    const percentage = totalPeriodMinutes > 0 ? Math.round((mins / totalPeriodMinutes) * 100) : 0;
    const targetPercentage = targetMinutes !== null && targetMinutes > 0
      ? Math.round((mins / targetMinutes) * 100)
      : null;

    return {
      projId,
      title: proj.title,
      color: proj.color,
      minutes: mins,
      percentage,
      targetMinutes,
      targetPercentage
    };
  }).sort((a, b) => b.minutes - a.minutes || (b.targetMinutes || 0) - (a.targetMinutes || 0));

  // Weekly daily breakdown
  const weeklyDailyMinutes = weekDaysInfo ? weekDaysInfo.map((dayInfo) => {
    const dStart = new Date(dayInfo.date);
    dStart.setHours(0, 0, 0, 0);
    const dEnd = new Date(dayInfo.date);
    dEnd.setHours(23, 59, 59, 999);

    const dayTotal = filteredEntries.reduce((sum, e) => {
      const et = new Date(e.startTime || e.createdAt).getTime();
      if (et >= dStart.getTime() && et <= dEnd.getTime()) {
        return sum + (Number(e.durationMinutes) || 0);
      }
      return sum;
    }, 0);

    const dayTarget = projects.reduce((sum, p) => {
      const t = getTargetMinutesForPeriod(p, 'daily', dayInfo.date);
      return sum + (t || 0);
    }, 0);

    return {
      ...dayInfo,
      minutes: dayTotal,
      targetMinutes: dayTarget
    };
  }) : [];

  const maxDayMinutes = weekDaysInfo
    ? Math.max(...weeklyDailyMinutes.map(d => Math.max(d.minutes, d.targetMinutes || 0)), 60)
    : 60;

  return (
    <div className="space-y-6">
      
      {/* Top Header: Period Selector & Date Navigator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Period Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800/80 w-full sm:w-auto justify-center">
          <button
            onClick={() => setPeriod('daily')}
            className={`flex-1 sm:flex-none px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
              period === 'daily'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            روزانه
          </button>
          <button
            onClick={() => setPeriod('weekly')}
            className={`flex-1 sm:flex-none px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
              period === 'weekly'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            هفتگی
          </button>
          <button
            onClick={() => setPeriod('monthly')}
            className={`flex-1 sm:flex-none px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
              period === 'monthly'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ماهانه
          </button>
        </div>

        {/* Date Navigator */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <button
            onClick={() => navigateDate(-1)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="دوره قبل"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/80 rounded-xl border border-slate-700/80">
            <CalendarIcon className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-slate-100 whitespace-nowrap">
              {rangeTitle}
            </span>
          </div>

          <button
            onClick={() => navigateDate(1)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="دوره بعد"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={resetToToday}
            className="text-xs px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
          >
            امروز
          </button>
        </div>

      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">مجموع زمان صرف‌شده</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100 tracking-tight">
            {formatMinutesHuman(totalPeriodMinutes)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            معادل {formatHoursDecimal(totalPeriodMinutes)}
            {totalTargetMinutes > 0 && (
              <span className="mr-1.5 text-slate-400">
                • هدف: {formatMinutesHuman(totalTargetMinutes)} ({toPersianDigits(Math.round((totalPeriodMinutes / totalTargetMinutes) * 100))}٪)
              </span>
            )}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">تعداد نوبت‌های ثبت‌شده</span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100 tracking-tight">
            {toPersianDigits(filteredEntries.length)} <span className="text-sm font-normal text-slate-400">بار</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            در این بازه زمانی
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">تعداد پروژه‌های فعال</span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100 tracking-tight">
            {toPersianDigits(activeProjectsCount)} <span className="text-sm font-normal text-slate-400">پروژه</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            دارای زمان ثبت‌شده
          </p>
        </div>

      </div>

      {/* Weekly Chart (if weekly view) */}
      {period === 'weekly' && weekDaysInfo && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <h3 className="font-bold text-slate-200 text-sm mb-4">
            توزیع زمان در روزهای هفته (شنبه تا جمعه)
          </h3>
          <div className="grid grid-cols-7 gap-2 pt-6 pb-2 items-end min-h-[160px]">
            {weeklyDailyMinutes.map((day, i) => {
              const heightPercent = maxDayMinutes > 0 ? Math.min(100, Math.round((day.minutes / maxDayMinutes) * 100)) : 0;
              const targetHeightPercent = day.targetMinutes > 0 && maxDayMinutes > 0
                ? Math.min(100, Math.round((day.targetMinutes / maxDayMinutes) * 100))
                : 0;
              return (
                <div key={i} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] text-slate-400 font-mono opacity-0 group-hover:opacity-100 transition-opacity text-center leading-tight">
                    {formatMinutesHuman(day.minutes)}
                    {day.targetMinutes > 0 && (
                      <span className="block text-[9px] text-slate-500">
                        هدف: {formatMinutesHuman(day.targetMinutes)}
                      </span>
                    )}
                  </span>
                  <div className="w-full max-w-[36px] bg-slate-800/70 rounded-t-lg h-28 relative flex items-end justify-center p-1">
                    {targetHeightPercent > 0 && (
                      <div
                        className="absolute left-0 right-0 border-t border-dashed border-amber-400/70 pointer-events-none z-10"
                        style={{ bottom: `${targetHeightPercent}%` }}
                        title={`زمان مورد نیاز: ${formatMinutesHuman(day.targetMinutes)}`}
                      />
                    )}
                    <div 
                      className="w-full bg-emerald-500/80 group-hover:bg-emerald-400 rounded-t-md transition-all duration-300"
                      style={{ height: `${Math.max(4, heightPercent)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-300">
                    {day.name}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {toPersianDigits(day.jalaliDay)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Project Breakdown Progress Bars */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <h3 className="font-bold text-slate-200 text-sm mb-4">
          سهم و عملکرد هر پروژه در این دوره
        </h3>

        {projectBreakdown.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            هیچ زمانی در این بازه ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-3.5">
            {projectBreakdown.map((item) => {
              const hasTarget = item.targetMinutes !== null;
              const hasPositiveTarget = hasTarget && item.targetMinutes > 0;
              const scaleMax = hasPositiveTarget
                ? Math.max(item.minutes, item.targetMinutes)
                : 0;
              const barWidth = hasPositiveTarget
                ? Math.round((item.minutes / scaleMax) * 100)
                : hasTarget
                ? (item.minutes > 0 ? 100 : 0)
                : item.percentage;
              const targetPos = hasPositiveTarget
                ? Math.round((item.targetMinutes / scaleMax) * 100)
                : 0;

              return (
                <div key={item.projId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                    <div className="flex items-center gap-2">
                      <span 
                        className="w-3 h-3 rounded-full shrink-0" 
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-slate-200">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <span className="font-semibold text-slate-200">{formatMinutesHuman(item.minutes)}</span>
                      {hasTarget ? (
                        <>
                          <span className="text-slate-500">از</span>
                          <span className="text-amber-300/90 font-medium">
                            {formatMinutesHuman(item.targetMinutes)} مورد نیاز
                          </span>
                          {item.targetPercentage !== null && (
                            <span
                              className={`font-semibold ${
                                item.targetPercentage >= 100 ? 'text-emerald-400' : 'text-amber-400/90'
                              }`}
                            >
                              ({toPersianDigits(item.targetPercentage)}٪)
                            </span>
                          )}
                          {item.percentage > 0 && (
                            <span className="text-[11px] text-slate-500 hidden sm:inline">
                              • سهم کل {toPersianDigits(item.percentage)}٪
                            </span>
                          )}
                        </>
                      ) : (
                        <span>({toPersianDigits(item.percentage)}٪)</span>
                      )}
                    </div>
                  </div>

                  {/* Progress track */}
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden relative">
                    {hasPositiveTarget && (
                      <div
                        className="absolute inset-y-0 right-0 bg-slate-700/50 pointer-events-none"
                        style={{ width: `${targetPos}%` }}
                      />
                    )}
                    <div 
                      className="h-full rounded-full transition-all duration-500 relative z-[1]"
                      style={{ 
                        width: `${barWidth}%`,
                        backgroundColor: item.color 
                      }}
                    />
                    {hasPositiveTarget && targetPos < 100 && (
                      <div
                        className="absolute inset-y-0 w-0.5 bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.8)] z-10 pointer-events-none"
                        style={{ right: `${targetPos}%` }}
                        title={`مقدار مورد نیاز: ${formatMinutesHuman(item.targetMinutes)}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detailed Entry Logs with inline note editor, timestamp, and sort toggle */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-200 text-sm">لیست جزئیات لاگ‌های ثبت‌شده</h3>
            <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700/60">
              {toPersianDigits(filteredEntries.length)} مورد
            </span>
          </div>

          {/* Sort order toggle button */}
          <button
            type="button"
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all active:scale-95"
            title="تغییر جهت چیدمان لاگ‌ها"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
            <span>{sortOrder === 'desc' ? 'جدیدترین در ابتدا' : 'قدیمی‌ترین در ابتدا'}</span>
          </button>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">
            رکوردی برای نمایش وجود ندارد.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredEntries.map((entry) => {
              const proj = projectMap.get(entry.projectId) || { title: 'پروژه حذف‌شده', color: '#64748b' };
              return (
                <EntryLogRow
                  key={entry.id}
                  entry={entry}
                  project={proj}
                  onDelete={onDeleteEntry}
                  onUpdateNote={onUpdateEntryNote}
                />
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
