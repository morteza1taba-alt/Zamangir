import React, { useState, useEffect } from 'react';
import { X, Clock, Calendar } from 'lucide-react';
import { 
  getJalaliDate, 
  jalaliToDate, 
  PERSIAN_MONTH_NAMES, 
  toPersianDigits, 
  toEnglishDigits 
} from '../utils/jalali';
import jalaali from 'jalaali-js';

export default function ManualEntryModal({
  isOpen,
  onClose,
  projects,
  defaultProjectId,
  onSaveEntry
}) {
  const [projectId, setProjectId] = useState('');
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('30');
  const [note, setNote] = useState('');

  // Jalali date picker state
  const todayJ = getJalaliDate(new Date());
  const [jYear, setJYear] = useState(todayJ.jy);
  const [jMonth, setJMonth] = useState(todayJ.jm);
  const [jDay, setJDay] = useState(todayJ.jd);

  useEffect(() => {
    if (isOpen) {
      setProjectId(defaultProjectId || (projects[0]?.id || ''));
      setHours('0');
      setMinutes('30');
      setNote('');
      const cur = getJalaliDate(new Date());
      setJYear(cur.jy);
      setJMonth(cur.jm);
      setJDay(cur.jd);
    }
  }, [isOpen, defaultProjectId, projects]);

  if (!isOpen) return null;

  const daysInMonth = jalaali.jalaaliMonthLength(jYear, jMonth);

  const handleSubmit = (e) => {
    e.preventDefault();
    const h = parseInt(toEnglishDigits(hours) || '0', 10);
    const m = parseInt(toEnglishDigits(minutes) || '0', 10);
    const totalMinutes = (h * 60) + m;

    if (totalMinutes <= 0) {
      alert('لطفاً مدت زمان معتبری (حداقل ۱ دقیقه) وارد کنید.');
      return;
    }

    if (!projectId) {
      alert('لطفاً یک پروژه را انتخاب کنید.');
      return;
    }

    // Convert Jalali date to standard Date timestamp
    const targetDate = jalaliToDate(jYear, jMonth, Math.min(jDay, daysInMonth), 12, 0, 0);

    onSaveEntry({
      projectId,
      durationMinutes: totalMinutes,
      manual: true,
      note: note.trim(),
      startTime: targetDate.toISOString(),
      endTime: targetDate.toISOString(),
      createdAt: new Date().toISOString()
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-slate-100 text-base">ثبت دستی زمان کار</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          {/* Project */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              انتخاب پروژه <span className="text-rose-400">*</span>
            </label>
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full bg-slate-800 text-slate-100 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {/* Jalali Date Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span>تاریخ انجام کار (تقویم شمسی)</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {/* Day */}
              <select
                value={jDay}
                onChange={(e) => setJDay(parseInt(e.target.value))}
                className="bg-slate-800 text-slate-100 text-xs sm:text-sm rounded-xl px-2 py-2 border border-slate-700 focus:outline-none focus:border-emerald-500"
              >
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => (
                  <option key={d} value={d}>
                    {toPersianDigits(d)}
                  </option>
                ))}
              </select>

              {/* Month */}
              <select
                value={jMonth}
                onChange={(e) => setJMonth(parseInt(e.target.value))}
                className="bg-slate-800 text-slate-100 text-xs sm:text-sm rounded-xl px-2 py-2 border border-slate-700 focus:outline-none focus:border-emerald-500"
              >
                {PERSIAN_MONTH_NAMES.map((name, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              {/* Year */}
              <select
                value={jYear}
                onChange={(e) => setJYear(parseInt(e.target.value))}
                className="bg-slate-800 text-slate-100 text-xs sm:text-sm rounded-xl px-2 py-2 border border-slate-700 focus:outline-none focus:border-emerald-500"
              >
                {[todayJ.jy - 1, todayJ.jy, todayJ.jy + 1].map(y => (
                  <option key={y} value={y}>
                    {toPersianDigits(y)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Duration: Hours & Minutes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              مدت زمان صرف‌شده <span className="text-rose-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center bg-slate-800 rounded-xl border border-slate-700 px-3 py-1 focus-within:border-emerald-500">
                  <input
                    type="number"
                    min="0"
                    max="24"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="w-full bg-transparent text-slate-100 text-sm py-1.5 focus:outline-none text-center font-mono"
                  />
                  <span className="text-xs text-slate-400 mr-2">ساعت</span>
                </div>
              </div>
              <div>
                <div className="flex items-center bg-slate-800 rounded-xl border border-slate-700 px-3 py-1 focus-within:border-emerald-500">
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    className="w-full bg-transparent text-slate-100 text-sm py-1.5 focus:outline-none text-center font-mono"
                  />
                  <span className="text-xs text-slate-400 mr-2">دقیقه</span>
                </div>
              </div>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              یادداشت یا شرح کار (اختیاری)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: حل مشکل لاگین، تست روی گوشی..."
              className="w-full bg-slate-800 text-slate-100 text-sm rounded-xl px-3.5 py-2 border border-slate-700 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Actions */}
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
              ثبت زمان
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
