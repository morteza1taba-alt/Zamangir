import { getMonthRange } from './jalali';

/**
 * Returns Persian weekday index (0 = Saturday ... 6 = Friday) for a JS Date
 */
export function getPersianWeekdayIndex(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return (d.getDay() + 1) % 7;
}

/**
 * Check whether a project has any active time target configured
 */
export function hasTimeTarget(timeTarget) {
  if (!timeTarget || !timeTarget.type || timeTarget.type === 'none') {
    return false;
  }
  if (timeTarget.type === 'daily') {
    return Array.isArray(timeTarget.dailyMinutes) && timeTarget.dailyMinutes.some(m => (Number(m) || 0) > 0);
  }
  if (timeTarget.type === 'weekly') {
    return (Number(timeTarget.weeklyMinutes) || 0) > 0;
  }
  if (timeTarget.type === 'monthly') {
    return (Number(timeTarget.monthlyMinutes) || 0) > 0;
  }
  return false;
}

/**
 * Calculate required target minutes for a project in a given report period ('daily' | 'weekly' | 'monthly')
 * Returns null if the project has no active target.
 */
export function getTargetMinutesForPeriod(project, period, currentDate = new Date()) {
  const target = project?.timeTarget;
  if (!hasTimeTarget(target)) return null;

  if (target.type === 'daily') {
    const days = target.dailyMinutes || [0, 0, 0, 0, 0, 0, 0];
    if (period === 'daily') {
      const wd = getPersianWeekdayIndex(currentDate);
      return Number(days[wd]) || 0;
    }
    if (period === 'weekly') {
      return days.reduce((sum, m) => sum + (Number(m) || 0), 0);
    }
    if (period === 'monthly') {
      const { start, monthLength } = getMonthRange(currentDate);
      let total = 0;
      for (let i = 0; i < monthLength; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        total += Number(days[getPersianWeekdayIndex(d)]) || 0;
      }
      return total;
    }
  }

  if (target.type === 'weekly') {
    const weekly = Number(target.weeklyMinutes) || 0;
    if (period === 'weekly') return weekly;
    if (period === 'daily') return Math.round(weekly / 7);
    if (period === 'monthly') {
      const { monthLength } = getMonthRange(currentDate);
      return Math.round((weekly * monthLength) / 7);
    }
  }

  if (target.type === 'monthly') {
    const monthly = Number(target.monthlyMinutes) || 0;
    const { monthLength } = getMonthRange(currentDate);
    if (period === 'monthly') return monthly;
    if (period === 'weekly') return Math.round((monthly * 7) / monthLength);
    if (period === 'daily') return Math.round(monthly / monthLength);
  }

  return null;
}
