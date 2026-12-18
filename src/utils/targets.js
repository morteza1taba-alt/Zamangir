import jalaali from 'jalaali-js';
import { getMonthRange, getWeekRange, getJalaliDate, getJalaliDateString } from './jalali';

/**
 * Returns Persian weekday index (0 = Saturday ... 6 = Friday) for a JS Date
 */
export function getPersianWeekdayIndex(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return (d.getDay() + 1) % 7;
}

/**
 * Check whether a project has any active base time target configured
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
 * Get date-specific override in minutes for a project on a given Date, or null if none.
 */
export function getDailyOverride(project, date = new Date()) {
  const overrides = project?.targetOverrides;
  if (!overrides || typeof overrides !== 'object') return null;
  const key = getJalaliDateString(date);
  if (Object.prototype.hasOwnProperty.call(overrides, key)) {
    const val = Number(overrides[key]);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  return null;
}

/**
 * Calculate required target minutes for a project in a given report period ('daily' | 'weekly' | 'monthly'),
 * taking into account any date-specific exceptions in project.targetOverrides.
 * Returns null if the project has no active target.
 */
export function getTargetMinutesForPeriod(project, period, currentDate = new Date()) {
  const target = project?.timeTarget;
  const hasBase = hasTimeTarget(target);

  if (!hasBase) {
    if (period === 'daily') {
      return getDailyOverride(project, currentDate);
    }
    return null;
  }

  if (target.type === 'daily') {
    const days = target.dailyMinutes || [0, 0, 0, 0, 0, 0, 0];
    const getDayMinutes = (d) => {
      const ov = getDailyOverride(project, d);
      if (ov !== null) return ov;
      return Number(days[getPersianWeekdayIndex(d)]) || 0;
    };

    if (period === 'daily') {
      return getDayMinutes(currentDate);
    }
    if (period === 'weekly') {
      const { days: weekDays } = getWeekRange(currentDate);
      return weekDays.reduce((sum, wd) => sum + getDayMinutes(wd.date), 0);
    }
    if (period === 'monthly') {
      const { start, monthLength } = getMonthRange(currentDate);
      let total = 0;
      for (let i = 0; i < monthLength; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        total += getDayMinutes(d);
      }
      return total;
    }
  }

  if (target.type === 'weekly') {
    const weekly = Number(target.weeklyMinutes) || 0;
    const dailyAvg = Math.round(weekly / 7);

    if (period === 'daily') {
      const ov = getDailyOverride(project, currentDate);
      return ov !== null ? ov : dailyAvg;
    }
    if (period === 'weekly') {
      const { days: weekDays } = getWeekRange(currentDate);
      let total = weekly;
      for (const wd of weekDays) {
        const ov = getDailyOverride(project, wd.date);
        if (ov !== null) total += (ov - dailyAvg);
      }
      return Math.max(0, total);
    }
    if (period === 'monthly') {
      const { start, monthLength } = getMonthRange(currentDate);
      let total = Math.round((weekly * monthLength) / 7);
      for (let i = 0; i < monthLength; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const ov = getDailyOverride(project, d);
        if (ov !== null) total += (ov - dailyAvg);
      }
      return Math.max(0, total);
    }
  }

  if (target.type === 'monthly') {
    const monthly = Number(target.monthlyMinutes) || 0;
    const { start, monthLength } = getMonthRange(currentDate);
    const dailyAvg = Math.round(monthly / monthLength);

    if (period === 'daily') {
      const ov = getDailyOverride(project, currentDate);
      return ov !== null ? ov : dailyAvg;
    }
    if (period === 'weekly') {
      const { days: weekDays } = getWeekRange(currentDate);
      let total = Math.round((monthly * 7) / monthLength);
      for (const wd of weekDays) {
        const ov = getDailyOverride(project, wd.date);
        if (ov !== null) total += (ov - dailyAvg);
      }
      return Math.max(0, total);
    }
    if (period === 'monthly') {
      let total = monthly;
      for (let i = 0; i < monthLength; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const ov = getDailyOverride(project, d);
        if (ov !== null) total += (ov - dailyAvg);
      }
      return Math.max(0, total);
    }
  }

  return null;
}

/**
 * Calculate required target minutes for a project across an arbitrary [startDate, endDate] range (inclusive),
 * taking into account any date-specific exceptions in project.targetOverrides.
 * Returns null if the project has no active target and no overrides in the range.
 */
export function getTargetMinutesForRange(project, startDate, endDate) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    return null;
  }

  const target = project?.timeTarget;
  const hasBase = hasTimeTarget(target);

  const daysList = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    daysList.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  if (!hasBase) {
    let total = 0;
    let foundOverride = false;
    for (const d of daysList) {
      const ov = getDailyOverride(project, d);
      if (ov !== null) {
        total += ov;
        foundOverride = true;
      }
    }
    return foundOverride ? total : null;
  }

  if (target.type === 'daily') {
    const days = target.dailyMinutes || [0, 0, 0, 0, 0, 0, 0];
    return daysList.reduce((sum, d) => {
      const ov = getDailyOverride(project, d);
      if (ov !== null) return sum + ov;
      return sum + (Number(days[getPersianWeekdayIndex(d)]) || 0);
    }, 0);
  }

  if (target.type === 'weekly') {
    const weekly = Number(target.weeklyMinutes) || 0;
    const dailyAvg = Math.round(weekly / 7);
    let total = Math.round((weekly * daysList.length) / 7);
    for (const d of daysList) {
      const ov = getDailyOverride(project, d);
      if (ov !== null) total += (ov - dailyAvg);
    }
    return Math.max(0, total);
  }

  if (target.type === 'monthly') {
    const monthly = Number(target.monthlyMinutes) || 0;
    let total = 0;
    for (const d of daysList) {
      const ov = getDailyOverride(project, d);
      if (ov !== null) {
        total += ov;
      } else {
        const { jy, jm } = getJalaliDate(d);
        const monthLength = jalaali.jalaaliMonthLength(jy, jm);
        total += Math.round(monthly / monthLength);
      }
    }
    return Math.max(0, total);
  }

  return null;
}
