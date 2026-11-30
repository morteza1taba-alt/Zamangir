import React from 'react';
import { Target } from 'lucide-react';
import {
  PERSIAN_WEEK_DAYS,
  formatMinutesHuman,
  toEnglishDigits,
  toPersianDigits
} from '../utils/jalali';

export const EMPTY_DAILY = [0, 0, 0, 0, 0, 0, 0];

export function parseTimeTarget(timeTarget) {
  if (timeTarget && timeTarget.type && timeTarget.type !== 'none') {
    return {
      targetType: timeTarget.type,
      dailyMode: timeTarget.dailyMode || 'grouped',
      dailyMinutes:
        Array.isArray(timeTarget.dailyMinutes) && timeTarget.dailyMinutes.length === 7
          ? [...timeTarget.dailyMinutes]
          : [...EMPTY_DAILY],
      weeklyMinutes: Number(timeTarget.weeklyMinutes) || 0,
      monthlyMinutes: Number(timeTarget.monthlyMinutes) || 0
    };
  }
  return {
    targetType: 'none',
    dailyMode: 'grouped',
    dailyMinutes: [...EMPTY_DAILY],
    weeklyMinutes: 0,
    monthlyMinutes: 0
  };
}

export function buildTimeTarget(state) {
  const { targetType, dailyMode, dailyMinutes, weeklyMinutes, monthlyMinutes } = state;
  if (targetType === 'daily') {
    const hasAny = dailyMinutes.some((m) => m > 0);
    if (hasAny) {
      return {
        type: 'daily',
        dailyMode,
        dailyMinutes: dailyMinutes.map((m) => Math.max(0, Number(m) || 0))
      };
    }
  } else if (targetType === 'weekly' && weeklyMinutes > 0) {
    return {
      type: 'weekly',
      weeklyMinutes: Math.max(0, Number(weeklyMinutes) || 0)
    };
  } else if (targetType === 'monthly' && monthlyMinutes > 0) {
    return {
      type: 'monthly',
      monthlyMinutes: Math.max(0, Number(monthlyMinutes) || 0)
    };
  }
  return null;
}

function splitMinutes(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins) || 0));
  return {
    hours: Math.floor(mins / 60),
    minutes: mins % 60
  };
}

function DurationInput({ label, totalMinutes, onChange }) {
  const { hours, minutes } = splitMinutes(totalMinutes);

  const handleHoursChange = (val) => {
    const clean = toEnglishDigits(val).replace(/[^0-9]/g, '');
    const h = Math.max(0, parseInt(clean || '0', 10));
    onChange(h * 60 + minutes);
  };

  const handleMinutesChange = (val) => {
    const clean = toEnglishDigits(val).replace(/[^0-9]/g, '');
    const m = Math.min(59, Math.max(0, parseInt(clean || '0', 10)));
    onChange(hours * 60 + m);
  };

  return (
    <div className="flex items-center justify-between gap-2 bg-slate-800/60 border border-slate-700/70 rounded-xl px-3 py-2">
      <span className="text-xs text-slate-300 font-medium truncate">{label}</span>
      <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
        <div className="flex items-center gap-1">
          <input
            type="text"
            inputMode="numeric"
            value={hours === 0 ? '' : hours}
            placeholder="0"
            onChange={(e) => handleHoursChange(e.target.value)}
            className="w-12 bg-slate-900 text-slate-100 text-xs text-center rounded-lg px-1.5 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
          />
          <span className="text-[11px] text-slate-400">ساعت</span>
        </div>
        <span className="text-slate-600 text-xs">:</span>
        <div className="flex items-center gap-1">
          <input
            type="text"
            inputMode="numeric"
            value={minutes === 0 ? '' : minutes}
            placeholder="0"
            onChange={(e) => handleMinutesChange(e.target.value)}
            className="w-12 bg-slate-900 text-slate-100 text-xs text-center rounded-lg px-1.5 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
          />
          <span className="text-[11px] text-slate-400">دقیقه</span>
        </div>
      </div>
    </div>
  );
}

export default function TimeTargetEditor({ value, onChange, showLabel = true }) {
  const { targetType, dailyMode, dailyMinutes, weeklyMinutes, monthlyMinutes } = value;

  const update = (patch) => onChange({ ...value, ...patch });

  const handleUniformDailyChange = (mins) => {
    update({ dailyMinutes: [mins, mins, mins, mins, mins, mins, mins] });
  };

  const handleSatToWedChange = (mins) => {
    update({
      dailyMinutes: [mins, mins, mins, mins, mins, dailyMinutes[5], dailyMinutes[6]]
    });
  };

  const handleSingleDayChange = (dayIdx, mins) => {
    const next = [...dailyMinutes];
    next[dayIdx] = mins;
    update({ dailyMinutes: next });
  };

  const dailyWeeklySum = dailyMinutes.reduce((s, m) => s + (Number(m) || 0), 0);

  return (
    <div className="space-y-3">
      {showLabel && (
        <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-emerald-400" />
          <span>زمان مورد نیاز (اختیاری)</span>
        </label>
      )}

      {/* Scale selector */}
      <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'none', label: 'ندارد' },
          { id: 'daily', label: 'روزانه' },
          { id: 'weekly', label: 'هفتگی' },
          { id: 'monthly', label: 'ماهانه' }
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => update({ targetType: opt.id })}
            className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
              targetType === opt.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Daily options */}
      {targetType === 'daily' && (
        <div className="space-y-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
          <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
            {[
              { id: 'uniform', label: 'همه روزها یکسان' },
              { id: 'grouped', label: 'ش-چ / پنج‌شنبه / جمعه' },
              { id: 'custom', label: 'تفکیک هر روز' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ dailyMode: m.id })}
                className={`py-1 px-1.5 text-[11px] font-medium rounded-md transition-all ${
                  dailyMode === m.id
                    ? 'bg-slate-700 text-emerald-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {dailyMode === 'uniform' && (
            <DurationInput
              label="هر روز"
              totalMinutes={dailyMinutes[0]}
              onChange={handleUniformDailyChange}
            />
          )}

          {dailyMode === 'grouped' && (
            <div className="space-y-2">
              <DurationInput
                label="شنبه تا چهارشنبه"
                totalMinutes={dailyMinutes[0]}
                onChange={handleSatToWedChange}
              />
              <DurationInput
                label="پنج‌شنبه"
                totalMinutes={dailyMinutes[5]}
                onChange={(mins) => handleSingleDayChange(5, mins)}
              />
              <DurationInput
                label="جمعه"
                totalMinutes={dailyMinutes[6]}
                onChange={(mins) => handleSingleDayChange(6, mins)}
              />
            </div>
          )}

          {dailyMode === 'custom' && (
            <div className="space-y-1.5">
              {PERSIAN_WEEK_DAYS.map((wd) => (
                <DurationInput
                  key={wd.index}
                  label={wd.name}
                  totalMinutes={dailyMinutes[wd.index]}
                  onChange={(mins) => handleSingleDayChange(wd.index, mins)}
                />
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 px-1">
            <span>مجموع هفتگی معادل:</span>
            <span className="font-semibold text-emerald-400">
              {toPersianDigits(formatMinutesHuman(dailyWeeklySum))}
            </span>
          </div>
        </div>
      )}

      {/* Weekly input */}
      {targetType === 'weekly' && (
        <DurationInput
          label="هدف هفتگی"
          totalMinutes={weeklyMinutes}
          onChange={(mins) => update({ weeklyMinutes: mins })}
        />
      )}

      {/* Monthly input */}
      {targetType === 'monthly' && (
        <DurationInput
          label="هدف ماهانه"
          totalMinutes={monthlyMinutes}
          onChange={(mins) => update({ monthlyMinutes: mins })}
        />
      )}
    </div>
  );
}
