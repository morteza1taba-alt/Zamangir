import jalaali from 'jalaali-js';

export const PERSIAN_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد',
  'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر',
  'دی', 'بهمن', 'اسفند'
];

export const PERSIAN_WEEK_DAYS = [
  { name: 'شنبه', index: 0, jsDay: 6 },
  { name: 'یکشنبه', index: 1, jsDay: 0 },
  { name: 'دوشنبه', index: 2, jsDay: 1 },
  { name: 'سه‌شنبه', index: 3, jsDay: 2 },
  { name: 'چهارشنبه', index: 4, jsDay: 3 },
  { name: 'پنج‌شنبه', index: 5, jsDay: 4 },
  { name: 'جمعه', index: 6, jsDay: 5 },
];

/**
 * Converts English digits to Persian digits
 */
export function toPersianDigits(str) {
  if (str === null || str === undefined) return '';
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(str).replace(/[0-9]/g, (w) => persianDigits[+w]);
}

/**
 * Converts Persian/Arabic digits to English digits
 */
export function toEnglishDigits(str) {
  if (!str) return '';
  return String(str)
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

/**
 * Get Jalali date object {jy, jm, jd} for a given JS Date or timestamp
 */
export function getJalaliDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/**
 * Convert Jalali {jy, jm, jd} to Gregorian Date
 */
export function jalaliToDate(jy, jm, jd, hour = 0, minute = 0, second = 0) {
  const g = jalaali.toGregorian(jy, jm, jd);
  return new Date(g.gy, g.gm - 1, g.gd, hour, minute, second);
}

/**
 * Format date to standard Jalali string: "۱۴۰۳/۰۹/۰۸"
 */
export function formatJalaliDate(date = new Date()) {
  const { jy, jm, jd } = getJalaliDate(date);
  const m = String(jm).padStart(2, '0');
  const d = String(jd).padStart(2, '0');
  return toPersianDigits(`${jy}/${m}/${d}`);
}

/**
 * Returns date in YYYY-MM-DD Jalali for input values
 */
export function getJalaliDateString(date = new Date()) {
  const { jy, jm, jd } = getJalaliDate(date);
  const m = String(jm).padStart(2, '0');
  const d = String(jd).padStart(2, '0');
  return `${jy}-${m}-${d}`;
}

/**
 * Returns full Persian display date: "شنبه، ۸ آذر ۱۴۰۳"
 */
export function formatJalaliFull(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const { jy, jm, jd } = getJalaliDate(d);
  const jsDay = d.getDay(); // 0 is Sunday, 6 is Saturday
  const weekDayObj = PERSIAN_WEEK_DAYS.find(w => w.jsDay === jsDay) || PERSIAN_WEEK_DAYS[0];
  const monthName = PERSIAN_MONTH_NAMES[jm - 1];

  return `${weekDayObj.name}، ${toPersianDigits(jd)} ${monthName} ${toPersianDigits(jy)}`;
}

/**
 * Format seconds into HH:MM:SS or MM:SS
 */
export function formatTimeOnly(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return toPersianDigits(`${h}:${m}`);
}

/**
 * Safely extract numeric timestamp from an entry for sorting & time display
 */
export function getEntryTimestamp(entry) {
  if (!entry) return 0;
  // If timer entry with endTime:
  if (!entry.manual && entry.endTime) {
    const t = new Date(entry.endTime).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  // If manual entry with createdAt:
  if (entry.createdAt) {
    const t = new Date(entry.createdAt).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  if (entry.endTime) {
    const t = new Date(entry.endTime).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  if (entry.startTime) {
    const t = new Date(entry.startTime).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  return 0;
}

/**
 * Format seconds into HH:MM:SS or MM:SS
 */
export function formatTimer(totalSeconds) {
  const s = Math.floor(totalSeconds % 60);
  const m = Math.floor((totalSeconds / 60) % 60);
  const h = Math.floor(totalSeconds / 3600);

  const pad = (n) => String(n).padStart(2, '0');
  if (h > 0) {
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

/**
 * Format minutes into readable Persian text: "۲ ساعت و ۳۰ دقیقه" or "۴۵ دقیقه"
 */
export function formatMinutesHuman(totalMinutes) {
  const mins = Math.round(totalMinutes);
  if (mins === 0) return '۰ دقیقه';
  const h = Math.floor(mins / 60);
  const m = mins % 60;

  if (h > 0 && m > 0) {
    return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
  } else if (h > 0) {
    return `${toPersianDigits(h)} ساعت`;
  }
  return `${toPersianDigits(m)} دقیقه`;
}

/**
 * Format minutes to decimal hours: "2.5 ساعت"
 */
export function formatHoursDecimal(totalMinutes) {
  const hours = (totalMinutes / 60).toFixed(1);
  return toPersianDigits(hours.endsWith('.0') ? hours.slice(0, -2) : hours) + ' ساعت';
}

/**
 * Get date range for a specific Persian day (start and end Date)
 */
export function getDayRange(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

/**
 * Get start (Saturday 00:00:00) and end (Friday 23:59:59) for the Persian week of a given date
 */
export function getWeekRange(date = new Date()) {
  const d = new Date(date);
  const jsDay = d.getDay(); // 0: Sun, 1: Mon, ..., 6: Sat
  // Distance to Saturday (index 0 in Persian week):
  // If Saturday (6): diff = 0
  // If Sunday (0): diff = 1
  // If Friday (5): diff = 6
  const diffToSaturday = (jsDay + 1) % 7;
  
  const start = new Date(d);
  start.setDate(d.getDate() - diffToSaturday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  // Generate 7 days of the week
  const days = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(start);
    cur.setDate(start.getDate() + i);
    const jDate = getJalaliDate(cur);
    days.push({
      date: cur,
      jalaliDay: jDate.jd,
      jalaliMonth: jDate.jm,
      jalaliYear: jDate.jy,
      name: PERSIAN_WEEK_DAYS[i].name,
      formatted: `${toPersianDigits(jDate.jd)} ${PERSIAN_MONTH_NAMES[jDate.jm - 1]}`
    });
  }

  return { start, end, days };
}

/**
 * Get start (1st day) and end (last day) of the Jalali month
 */
export function getMonthRange(date = new Date()) {
  const { jy, jm } = getJalaliDate(date);
  const monthDays = jalaali.jalaaliMonthLength(jy, jm);

  const start = jalaliToDate(jy, jm, 1, 0, 0, 0);
  const end = jalaliToDate(jy, jm, monthDays, 23, 59, 59);

  return {
    start,
    end,
    jy,
    jm,
    monthLength: monthDays,
    monthName: PERSIAN_MONTH_NAMES[jm - 1],
    title: `${PERSIAN_MONTH_NAMES[jm - 1]} ${toPersianDigits(jy)}`
  };
}
