import React, { useState, useEffect } from 'react';
import { X, Target } from 'lucide-react';
import TimeTargetEditor, { parseTimeTarget, buildTimeTarget } from './TimeTargetEditor';

export default function ProjectTargetModal({ isOpen, onClose, onSave, project }) {
  const [targetState, setTargetState] = useState(() => parseTimeTarget(null));

  useEffect(() => {
    if (isOpen && project) {
      setTargetState(parseTimeTarget(project.timeTarget));
    }
  }, [isOpen, project]);

  if (!isOpen || !project) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      id: project.id,
      timeTarget: buildTimeTarget(targetState)
    });
    onClose();
  };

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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <TimeTargetEditor
            value={targetState}
            onChange={setTargetState}
            showLabel={false}
          />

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
