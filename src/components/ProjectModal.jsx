import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import TimeTargetEditor, { parseTimeTarget, buildTimeTarget } from './TimeTargetEditor';

const PRESET_COLORS = [
  '#10b981', // Emerald
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#f43f5e', // Rose
  '#f59e0b', // Amber
  '#ea580c', // Orange
];

export default function ProjectModal({ isOpen, onClose, onSave, projectToEdit }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [targetState, setTargetState] = useState(() => parseTimeTarget(null));

  useEffect(() => {
    if (projectToEdit) {
      setTitle(projectToEdit.title || '');
      setDescription(projectToEdit.description || '');
      setColor(projectToEdit.color || PRESET_COLORS[0]);
      setTargetState(parseTimeTarget(projectToEdit.timeTarget));
    } else {
      setTitle('');
      setDescription('');
      setColor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
      setTargetState(parseTimeTarget(null));
    }
  }, [projectToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      id: projectToEdit ? projectToEdit.id : undefined,
      title: title.trim(),
      description: description.trim(),
      color,
      timeTarget: buildTimeTarget(targetState)
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div 
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
          <h3 className="font-bold text-slate-100 text-base">
            {projectToEdit ? 'ویرایش پروژه' : 'تعریف پروژه جدید'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              نام پروژه <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً: پروژه طراحی وب‌سایت"
              className="w-full bg-slate-800 text-slate-100 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              توضیحات کوتاه (اختیاری)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="هدف پروژه، جزئیات یا وظایف اصلی..."
              className="w-full bg-slate-800 text-slate-100 text-sm rounded-xl px-3.5 py-2 border border-slate-700 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Color palette */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              رنگ اختصاصی پروژه
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-8 h-8 rounded-full transition-all flex items-center justify-center relative active:scale-95"
                  style={{ backgroundColor: c }}
                >
                  {color === c && (
                    <Check className="w-4 h-4 text-white stroke-[3]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Time Target / Required Time */}
          <div className="pt-2 border-t border-slate-800/80">
            <TimeTargetEditor
              value={targetState}
              onChange={setTargetState}
            />
          </div>

          {/* Buttons */}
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
              disabled={!title.trim()}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium text-sm rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
            >
              {projectToEdit ? 'ذخیره تغییرات' : 'ایجاد پروژه'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
