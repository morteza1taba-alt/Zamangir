import React, { useState, useEffect, useRef } from 'react';
import { Check, X, Clock, Trash2, ArrowRight } from 'lucide-react';
import { formatTimer, formatMinutesHuman, formatTimeOnly, toPersianDigits } from '../utils/jalali';

export default function StopTimerModal({
  isOpen,
  onClose,
  activeTimer,
  project,
  onConfirmSave,
  onDiscard
}) {
  const [note, setNote] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && activeTimer) {
      setNote(activeTimer.note || '');
      const now = Date.now();
      const start = new Date(activeTimer.startTime).getTime();
      const diff = Math.max(0, Math.floor((now - start) / 1000));
      setElapsedSeconds(diff);

      // Auto focus input
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, activeTimer]);

  if (!isOpen || !activeTimer) return null;

  const startTimeDate = new Date(activeTimer.startTime);
  const endTimeDate = new Date();
  const durationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirmSave(note.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span 
              className="w-3.5 h-3.5 rounded-full shadow-sm"
              style={{ backgroundColor: project?.color || '#10b981' }}
            />
            <h3 className="font-bold text-slate-100 text-base">
              پایان تایمر: {project?.title || 'پروژه'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            title="بستن و ادامه تایمر"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          {/* Summary Box */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block mb-0.5">مدت زمان صرف‌شده</span>
              <span className="text-lg font-bold text-emerald-400 font-mono">
                {formatMinutesHuman(durationMinutes)}
              </span>
            </div>
            <div className="text-left">
              <span className="text-xs text-slate-500 block mb-0.5">بازه زمانی</span>
              <span className="text-xs text-slate-300 font-medium font-mono">
                {formatTimeOnly(startTimeDate)} تا {formatTimeOnly(endTimeDate)}
              </span>
            </div>
          </div>

          {/* Note Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              در حال انجام چه کاری بودید؟ (اختیاری)
            </label>
            <textarea
              ref={inputRef}
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: طراحی رابط کاربری، حل مشکل ذخیره‌سازی، هماهنگی تلفنی..."
              className="w-full bg-slate-800 text-slate-100 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500 placeholder:text-slate-500 transition-colors"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onConfirmSave(note.trim());
                }
              }}
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              نکته: می‌توانید بدون نوشتن هم مستقیماً دکمه ثبت (یا کلید اینتر) را بزنید.
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onDiscard}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors"
              title="تایمر متوقف شده و رکوردی ثبت نمی‌شود"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>لغو بدون ثبت</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-xl transition-colors"
              >
                ادامه تایمر
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
              >
                <Check className="w-4 h-4" />
                <span>ثبت زمان</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
}
