import React, { useState, useEffect } from 'react';
import { X, Target, CalendarOff, Trash2, Plus } from 'lucide-react';
import jalaali from 'jalaali-js';
import TimeTargetEditor, { parseTimeTarget, buildTimeTarget } from './TimeTargetEditor';
import {
  getJalaliDate,
  PERSIAN_MONTH_NAMES,
  formatMinutesHuman,
  toPersianDigits,
  toEnglishDigits
} from '../utils/jalali';

function formatJalaliKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return key;
  return `${toPersianDigits(d)} ${PERSIAN_MONTH_NAMES[m - 1] || ''} ${toPersianDigits(y)}`;
}

export default function ProjectTargetModal({ isOpen, onClose, onSave, project }) {
  const [targetState, setTargetState] = useState(() => parseTimeTarget(null));
  const [overrides, setOverrides] = useState({});

  const todayJ = getJalaliDate(new Date());
  const [exYear, setExYear] = useState(todayJ.jy);
  const [exMonth, setExMonth] = useState(todayJ.jm);
  const [exDay, setExDay] = useState(todayJ.jd);
  const [exHours, setExHours] = useState('0');
  const [exMinutes, setExMinutes] = useState('0');

  useEffect(() => {
    if (isOpen && project) {
      setTargetState(parseTimeTarget(project.timeTarget));
      setOverrides(project.targetOverrides ? { ...project.targetOverrides } : {});
      const cur = getJalaliDate(new Date());
      setExYear(cur.jy);
      setExMonth(cur.jm);
      setExDay(cur.jd);
      setExHours('0');
      setExMinutes('0');
    }
  }, [isOpen, project]);

  if (!isOpen || !project) return null;

  const daysInMonth = jalaali.jalaaliMonthLength(exYear, exMonth);
  const safeDay = Math.min(exDay, daysInMonth);
  const selectedKey = `${exYear}-${String(exMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;

  const handleAddException = (minsOverride = null) => {
    let mins = minsOverride;
    if (mins === null) {
      const h = Math.max(0, parseInt(toEnglishDigits(exHours) || '0', 10) || 0);
      const m = Math.min(59, Math.max(0, parseInt(toEnglishDigits(exMinutes) || '0', 10) || 0));
      mins = h * 60 + m;
    }
    setOverrides((prev) => ({
      ...prev,
      [selectedKey]: mins
    }));
  };

  const handleRemoveException = (key) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      id: project.id,
      timeTarget: buildTimeTarget(targetState),
      targetOverrides: Object.keys(overrides).length > 0 ? overrides : {}
    });
    onClose();
  };

  const sortedOverrideEntries = Object.entries(overrides).sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Target className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-slate-100 text-sm sm:text-base truncate">
                زمان مورد نیاز پروژه
              </h3>
              <p className="text-xs text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: project.color || '#10b981' }}
                />
                <span className="truncate">{project.title}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          <TimeTargetEditor
            value={targetState}
            onChange={setTargetState}
            showLabel={false}
          />

          {/* Date-specific exceptions */}
          <div className="pt-4 border-t border-slate-800/80 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <CalendarOff className="w-3.5 h-3.5 text-amber-400" />
              <span>استثنای یک روز خاص (تعطیلی یا کاهش موظفی)</span>
            </div>

            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 space-y-2.5">
              {/* Jalali date picker */}
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={safeDay}
                  onChange={(e) => setExDay(parseInt(e.target.value, 10))}
                  className="bg-slate-800 text-slate-100 text-xs rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
                >
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {toPersianDigits(d)}
                    </option>
                  ))}
                </select>
                <select
                  value={exMonth}
                  onChange={(e) => setExMonth(parseInt(e.target.value, 10))}
                  className="bg-slate-800 text-slate-100 text-xs rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
                >
                  {PERSIAN_MONTH_NAMES.map((name, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={exYear}
                  onChange={(e) => setExYear(parseInt(e.target.value, 10))}
                  className="bg-slate-800 text-slate-100 text-xs rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
                >
                  {[todayJ.jy - 1, todayJ.jy, todayJ.jy + 1].map((y) => (
                    <option key={y} value={y}>
                      {toPersianDigits(y)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom duration + Quick Off button */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5" dir="ltr">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={exHours}
                    onChange={(e) => setExHours(toEnglishDigits(e.target.value).replace(/[^0-9]/g, ''))}
                    className="w-11 bg-slate-900 text-slate-100 text-xs text-center rounded-lg px-1 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
                    placeholder="0"
                  />
                  <span className="text-[11px] text-slate-400">ساعت</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={exMinutes}
                    onChange={(e) => setExMinutes(toEnglishDigits(e.target.value).replace(/[^0-9]/g, ''))}
                    className="w-11 bg-slate-900 text-slate-100 text-xs text-center rounded-lg px-1 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
                    placeholder="0"
                  />
                  <span className="text-[11px] text-slate-400">دقیقه</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddException(0)}
                    className="px-2.5 py-1.5 text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-lg transition-colors"
                  >
                    تعطیل (۰)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddException(null)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>ثبت</span>
                  </button>
                </div>
              </div>

              {/* List of active exceptions */}
              {sortedOverrideEntries.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5 max-h-32 overflow-y-auto">
                  {sortedOverrideEntries.map(([key, mins]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between text-xs bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800"
                    >
                      <span className="text-slate-300">{formatJalaliKey(key)}</span>
                      <div className="flex items-center gap-2">
                        <span className={mins === 0 ? 'text-amber-400 font-medium' : 'text-emerald-400 font-medium'}>
                          {mins === 0 ? 'تعطیل (۰ دقیقه)' : formatMinutesHuman(mins)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveException(key)}
                          className="p-0.5 text-slate-500 hover:text-rose-400 transition-colors"
                          title="حذف استثنا"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-xl transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
            >
              ذخیره زمان مورد نیاز
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
