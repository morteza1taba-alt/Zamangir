import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Calendar as CalendarIcon, 
  Trash2, 
  ArrowUpDown,
  CalendarOff 
} from 'lucide-react';
import jalaali from 'jalaali-js';
import { 
  formatJalaliFull, 
  formatJalaliDate,
  formatMinutesHuman, 
  formatTimeOnly,
  getEntryTimestamp,
  getJalaliDate,
  getJalaliDateString,
  jalaliToDate,
  PERSIAN_MONTH_NAMES,
  toPersianDigits,
  toEnglishDigits,
  getDayRange,
  getWeekRange,
  getMonthRange
} from '../utils/jalali';
import { getTargetMinutesForPeriod, getTargetMinutesForRange, getDailyOverride } from '../utils/targets';

// Compact Jalali date selector (Day / Month / Year)
function JalaliDateSelect({ value, onChange, years }) {
  const daysInMonth = jalaali.jalaaliMonthLength(value.jy, value.jm);
  const clampedDay = Math.min(value.jd, daysInMonth);

  const updatePart = (part, numVal) => {
    const next = { ...value, [part]: numVal };
    const maxD = jalaali.jalaaliMonthLength(next.jy, next.jm);
    if (next.jd > maxD) next.jd = maxD;
    onChange(next);
  };

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={clampedDay}
        onChange={(e) => updatePart('jd', parseInt(e.target.value, 10))}
        className="bg-slate-800 text-slate-100 text-xs rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
        aria-label="روز"
      >
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {toPersianDigits(d)}
          </option>
        ))}
      </select>

      <select
        value={value.jm}
        onChange={(e) => updatePart('jm', parseInt(e.target.value, 10))}
        className="bg-slate-800 text-slate-100 text-xs rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
        aria-label="ماه"
      >
        {PERSIAN_MONTH_NAMES.map((name, idx) => (
          <option key={idx + 1} value={idx + 1}>
            {name}
          </option>
        ))}
      </select>

      <select
        value={value.jy}
        onChange={(e) => updatePart('jy', parseInt(e.target.value, 10))}
        className="bg-slate-800 text-slate-100 text-xs rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
        aria-label="سال"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {toPersianDigits(y)}
          </option>
        ))}
      </select>
    </div>
  );
}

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

export default function ReportsView({ projects, entries, onDeleteEntry, onUpdateEntryNote, onSaveProject }) {
  const [period, setPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly' | 'custom'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return getJalaliDate(d);
  });
  const [customEnd, setCustomEnd] = useState(() => getJalaliDate(new Date()));
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' | 'asc'
  const [weeklyChartProjectId, setWeeklyChartProjectId] = useState('all');
  const [editingOverrideProjId, setEditingOverrideProjId] = useState(null);
  const [ovHours, setOvHours] = useState('0');
  const [ovMinutes, setOvMinutes] = useState('0');

  const todayJ = getJalaliDate(new Date());
  const minEntryYear = entries.reduce((minY, e) => {
    const t = getEntryTimestamp(e);
    if (!t) return minY;
    const jy = getJalaliDate(t).jy;
    return jy < minY ? jy : minY;
  }, todayJ.jy - 2);
  const startYear = Math.min(minEntryYear, customStart.jy, todayJ.jy - 2);
  const endYear = Math.max(todayJ.jy + 1, customEnd.jy);
  const jalaliYears = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);

  const compareJalali = (a, b) => {
    if (a.jy !== b.jy) return a.jy - b.jy;
    if (a.jm !== b.jm) return a.jm - b.jm;
    return a.jd - b.jd;
  };

  const handleCustomStartChange = (nextStart) => {
    setCustomStart(nextStart);
    if (compareJalali(nextStart, customEnd) > 0) {
      setCustomEnd(nextStart);
    }
  };

  const handleCustomEndChange = (nextEnd) => {
    setCustomEnd(nextEnd);
    if (compareJalali(nextEnd, customStart) < 0) {
      setCustomStart(nextEnd);
    }
  };

  const applyCustomPreset = (preset) => {
    const now = new Date();
    if (preset === '7d') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setCustomStart(getJalaliDate(start));
      setCustomEnd(getJalaliDate(now));
    } else if (preset === '30d') {
      const start = new Date(now);
      start.setDate(now.getDate() - 29);
      setCustomStart(getJalaliDate(start));
      setCustomEnd(getJalaliDate(now));
    } else if (preset === 'thisMonth') {
      const cur = getJalaliDate(now);
      setCustomStart({ jy: cur.jy, jm: cur.jm, jd: 1 });
      setCustomEnd(cur);
    }
  };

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
  } else if (period === 'monthly') {
    const r = getMonthRange(currentDate);
    rangeStart = r.start;
    rangeEnd = r.end;
    rangeTitle = r.title;
  } else {
    const startDays = jalaali.jalaaliMonthLength(customStart.jy, customStart.jm);
    const endDays = jalaali.jalaaliMonthLength(customEnd.jy, customEnd.jm);
    rangeStart = jalaliToDate(customStart.jy, customStart.jm, Math.min(customStart.jd, startDays), 0, 0, 0);
    rangeEnd = jalaliToDate(customEnd.jy, customEnd.jm, Math.min(customEnd.jd, endDays), 23, 59, 59);
    rangeEnd.setMilliseconds(999);
    const dayCount = Math.max(1, Math.round((rangeEnd.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24)));
    rangeTitle = `از ${formatJalaliDate(rangeStart)} تا ${formatJalaliDate(rangeEnd)} (${toPersianDigits(dayCount)} روز)`;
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

  const currentDateKey = getJalaliDateString(currentDate);

  const openOverrideEditor = (projId, currentTargetMins) => {
    if (editingOverrideProjId === projId) {
      setEditingOverrideProjId(null);
      return;
    }
    const mins = Math.max(0, Number(currentTargetMins) || 0);
    setOvHours(String(Math.floor(mins / 60)));
    setOvMinutes(String(mins % 60));
    setEditingOverrideProjId(projId);
  };

  const applyDailyOverride = (projId, minutesOrNull) => {
    const proj = projectMap.get(projId);
    if (!proj || !onSaveProject) return;
    const nextOverrides = { ...(proj.targetOverrides || {}) };
    if (minutesOrNull === null) {
      delete nextOverrides[currentDateKey];
    } else {
      nextOverrides[currentDateKey] = Math.max(0, Number(minutesOrNull) || 0);
    }
    onSaveProject({
      id: projId,
      targetOverrides: nextOverrides
    });
    setEditingOverrideProjId(null);
  };

  // Collect all project IDs that either have logged time, a positive target, or a daily override for this day
  const breakdownIds = new Set(Object.keys(projectTotals));
  let totalTargetMinutes = 0;

  projects.forEach((p) => {
    const t = period === 'custom'
      ? getTargetMinutesForRange(p, rangeStart, rangeEnd)
      : getTargetMinutesForPeriod(p, period, currentDate);
    const hasOv = period === 'daily' && getDailyOverride(p, currentDate) !== null;
    if ((t !== null && t > 0) || hasOv) {
      if (t !== null && t > 0) totalTargetMinutes += t;
      breakdownIds.add(p.id);
    }
  });

  const projectBreakdown = Array.from(breakdownIds).map((projId) => {
    const mins = projectTotals[projId] || 0;
    const proj = projectMap.get(projId) || { title: 'پروژه حذف‌شده', color: '#64748b' };
    const targetMinutes = projectMap.has(projId)
      ? (period === 'custom'
          ? getTargetMinutesForRange(proj, rangeStart, rangeEnd)
          : getTargetMinutesForPeriod(proj, period, currentDate))
      : null;
    const hasDailyOverride = period === 'daily' && projectMap.has(projId) && getDailyOverride(proj, currentDate) !== null;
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
      targetPercentage,
      hasDailyOverride
    };
  }).sort((a, b) => b.minutes - a.minutes || (b.targetMinutes || 0) - (a.targetMinutes || 0));

  // Weekly daily breakdown
  const selectedChartProject = weeklyChartProjectId !== 'all' ? projectMap.get(weeklyChartProjectId) : null;
  const weeklyDailyMinutes = weekDaysInfo ? weekDaysInfo.map((dayInfo) => {
    const dStart = new Date(dayInfo.date);
    dStart.setHours(0, 0, 0, 0);
    const dEnd = new Date(dayInfo.date);
    dEnd.setHours(23, 59, 59, 999);

    const byProject = {};
    let dayTotal = 0;
    filteredEntries.forEach((e) => {
      if (selectedChartProject && e.projectId !== selectedChartProject.id) return;
      const et = new Date(e.startTime || e.createdAt).getTime();
      if (et >= dStart.getTime() && et <= dEnd.getTime()) {
        const mins = Number(e.durationMinutes) || 0;
        dayTotal += mins;
        byProject[e.projectId] = (byProject[e.projectId] || 0) + mins;
      }
    });

    const segments = Object.entries(byProject)
      .map(([projId, mins]) => {
        const proj = projectMap.get(projId) || { title: 'پروژه حذف‌شده', color: '#64748b' };
        return { projId, title: proj.title, color: proj.color, minutes: mins };
      })
      .sort((a, b) => b.minutes - a.minutes);

    // Only show daily target line when a specific project is selected
    const dayTarget = selectedChartProject
      ? (getTargetMinutesForPeriod(selectedChartProject, 'daily', dayInfo.date) || 0)
      : 0;

    return {
      ...dayInfo,
      minutes: dayTotal,
      segments,
      targetMinutes: dayTarget
    };
  }) : [];

  const maxDayMinutes = weekDaysInfo
    ? Math.max(...weeklyDailyMinutes.map(d => Math.max(d.minutes, d.targetMinutes || 0)), 60)
    : 60;

  return (
    <div className="space-y-6">
      
      {/* Top Header: Period Selector & Date Navigator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Period Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800/80 w-full sm:w-auto justify-center flex-wrap">
            <button
              onClick={() => setPeriod('daily')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                period === 'daily'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              روزانه
            </button>
            <button
              onClick={() => setPeriod('weekly')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                period === 'weekly'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              هفتگی
            </button>
            <button
              onClick={() => setPeriod('monthly')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                period === 'monthly'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ماهانه
            </button>
            <button
              onClick={() => setPeriod('custom')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                period === 'custom'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              بازه انتخابی
            </button>
          </div>

          {/* Date Navigator or Custom Range Summary */}
          {period !== 'custom' ? (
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
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/80 rounded-xl border border-slate-700/80">
              <CalendarIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-slate-100 whitespace-nowrap">
                {rangeTitle}
              </span>
            </div>
          )}

        </div>

        {/* Custom Date Range Picker Controls */}
        {period === 'custom' && (
          <div className="pt-3 border-t border-slate-800/80 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400">از تاریخ:</span>
                <JalaliDateSelect
                  value={customStart}
                  onChange={handleCustomStartChange}
                  years={jalaliYears}
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400">تا تاریخ:</span>
                <JalaliDateSelect
                  value={customEnd}
                  onChange={handleCustomEndChange}
                  years={jalaliYears}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => applyCustomPreset('7d')}
                className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/70 transition-colors"
              >
                ۷ روز اخیر
              </button>
              <button
                type="button"
                onClick={() => applyCustomPreset('30d')}
                className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/70 transition-colors"
              >
                ۳۰ روز اخیر
              </button>
              <button
                type="button"
                onClick={() => applyCustomPreset('thisMonth')}
                className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/70 transition-colors"
              >
                ماه جاری
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Weekly Chart (if weekly view) */}
      {period === 'weekly' && weekDaysInfo && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
            <h3 className="font-bold text-slate-200 text-sm">
              توزیع زمان در روزهای هفته (شنبه تا جمعه)
            </h3>
            <select
              value={weeklyChartProjectId}
              onChange={(e) => setWeeklyChartProjectId(e.target.value)}
              className="bg-slate-800 text-slate-200 text-xs rounded-xl px-3 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">همه پروژه‌ها</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-7 gap-2 pt-6 pb-2 items-end min-h-[160px]">
            {weeklyDailyMinutes.map((day, i) => {
              const heightPercent = maxDayMinutes > 0 ? Math.min(100, Math.round((day.minutes / maxDayMinutes) * 100)) : 0;
              const targetHeightPercent = day.targetMinutes > 0 && maxDayMinutes > 0
                ? Math.min(100, Math.round((day.targetMinutes / maxDayMinutes) * 100))
                : 0;
              return (
                <div key={i} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] text-slate-400 font-mono opacity-0 group-hover:opacity-100 transition-opacity text-center leading-tight">
                    {selectedChartProject ? '' : 'مجموع: '}{formatMinutesHuman(day.minutes)}
                    {day.targetMinutes > 0 && (
                      <span className="block text-[9px] text-amber-300/90">
                        هدف: {formatMinutesHuman(day.targetMinutes)}
                      </span>
                    )}
                  </span>
                  <div className="w-full max-w-[36px] bg-slate-800/70 rounded-t-lg h-28 relative flex items-end justify-center p-1">
                    {targetHeightPercent > 0 && (
                      <div
                        className="absolute left-0 right-0 border-t border-dashed border-amber-400/70 pointer-events-none z-10"
                        style={{ bottom: `${targetHeightPercent}%` }}
                        title={`زمان مورد نیاز کل: ${formatMinutesHuman(day.targetMinutes)}`}
                      />
                    )}
                    {day.minutes > 0 ? (
                      <div
                        className="w-full rounded-t-md overflow-hidden flex flex-col-reverse transition-all duration-300"
                        style={{ height: `${Math.max(4, heightPercent)}%` }}
                      >
                        {day.segments.map((seg) => (
                          <div
                            key={seg.projId}
                            style={{
                              height: `${(seg.minutes / day.minutes) * 100}%`,
                              backgroundColor: seg.color
                            }}
                            title={`${seg.title}: ${formatMinutesHuman(seg.minutes)}`}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="w-full bg-slate-700/40 rounded-t-md" style={{ height: '4%' }} />
                    )}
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
        <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
          <h3 className="font-bold text-slate-200 text-sm">
            سهم و عملکرد هر پروژه در این دوره
          </h3>
          <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
            مجموع: {formatMinutesHuman(totalPeriodMinutes)}
          </span>
        </div>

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
                          {item.hasDailyOverride && (
                            <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded">
                              استثنا
                            </span>
                          )}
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
                      {period === 'daily' && projectMap.has(item.projId) && onSaveProject && (
                        <button
                          type="button"
                          onClick={() => openOverrideEditor(item.projId, item.targetMinutes)}
                          className={`p-1 rounded-md transition-colors ${
                            editingOverrideProjId === item.projId || item.hasDailyOverride
                              ? 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                              : 'text-slate-500 hover:text-amber-300 hover:bg-slate-800'
                          }`}
                          title="تغییر موظفی این روز (استثنا)"
                        >
                          <CalendarOff className="w-3.5 h-3.5" />
                        </button>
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

                  {/* Inline quick exception editor (Daily view only) */}
                  {period === 'daily' && editingOverrideProjId === item.projId && (
                    <div className="flex items-center justify-between gap-2 flex-wrap bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 mt-1">
                      <div className="flex items-center gap-1.5" dir="ltr">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={ovHours}
                          onChange={(e) => setOvHours(toEnglishDigits(e.target.value).replace(/[^0-9]/g, ''))}
                          className="w-11 bg-slate-900 text-slate-100 text-xs text-center rounded-lg px-1 py-1 border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
                          placeholder="0"
                        />
                        <span className="text-[11px] text-slate-400">ساعت</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={ovMinutes}
                          onChange={(e) => setOvMinutes(toEnglishDigits(e.target.value).replace(/[^0-9]/g, ''))}
                          className="w-11 bg-slate-900 text-slate-100 text-xs text-center rounded-lg px-1 py-1 border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
                          placeholder="0"
                        />
                        <span className="text-[11px] text-slate-400">دقیقه</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyDailyOverride(item.projId, 0)}
                          className="px-2.5 py-1 text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-lg transition-colors"
                        >
                          تعطیل (۰)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const h = Math.max(0, parseInt(ovHours || '0', 10) || 0);
                            const m = Math.min(59, Math.max(0, parseInt(ovMinutes || '0', 10) || 0));
                            applyDailyOverride(item.projId, h * 60 + m);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
                        >
                          ثبت
                        </button>
                        {item.hasDailyOverride && (
                          <button
                            type="button"
                            onClick={() => applyDailyOverride(item.projId, null)}
                            className="px-2.5 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                          >
                            بازگشت به عادی
                          </button>
                        )}
                      </div>
                    </div>
                  )}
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
