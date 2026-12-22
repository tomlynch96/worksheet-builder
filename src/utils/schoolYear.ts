/**
 * Rough calendar for a scheme's teaching weeks. Schemes only store week numbers, so dates are
 * worked out from typical English term dates and a start date the teacher can correct.
 */

export const TOTAL_WEEKS = 39

const DAY = 24 * 60 * 60 * 1000

/** The Monday of the week that holds this date (UTC, so clock changes don't matter). */
function mondayOf(d: Date): Date {
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY)
}

const utc = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day))

/** Easter Sunday (anonymous Gregorian algorithm). */
function easter(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return utc(year, Math.floor(n / 31), (n % 31) + 1)
}

/** "2026-27" → 2026 */
export function startYearOf(academicYear: string): number {
  return Number(academicYear.slice(0, 4))
}

export function academicYearOf(date: Date): string {
  // From July teachers are planning the year that starts in September
  const start = date.getMonth() >= 6 ? date.getFullYear() : date.getFullYear() - 1
  return `${start}-${String(start + 1).slice(2)}`
}

export function defaultFirstDay(academicYear: string): string {
  return mondayOf(utc(startYearOf(academicYear), 9, 3)).toISOString().slice(0, 10)
}

/** The Mondays of weeks 1 to 39, skipping half terms, Christmas and Easter. */
export function teachingWeeks(academicYear: string, firstDay = defaultFirstDay(academicYear)): Date[] {
  const y = startYearOf(academicYear)
  const holidays = [
    mondayOf(utc(y, 10, 31)),            // October half term: last Monday of the month
    mondayOf(utc(y, 12, 25)),
    new Date(mondayOf(utc(y, 12, 25)).getTime() + 7 * DAY),
    mondayOf(utc(y + 1, 2, 21)),         // February half term: third Monday
    mondayOf(easter(y + 1)),             // the week that ends on Easter Sunday
    new Date(easter(y + 1).getTime() + DAY),
    mondayOf(utc(y + 1, 5, 31)),         // May half term
  ].map(d => d.getTime())

  const weeks: Date[] = []
  let monday = mondayOf(new Date(`${firstDay}T00:00:00Z`))
  while (weeks.length < TOTAL_WEEKS) {
    if (!holidays.includes(monday.getTime())) weeks.push(monday)
    monday = new Date(monday.getTime() + 7 * DAY)
  }
  return weeks
}

/** Where today falls: a teaching week, the week after a holiday, or nowhere in this year. */
export function weekNow(weeks: Date[], today = new Date()): { week: number; holiday: boolean } | null {
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  if (now < weeks[0].getTime() || now >= weeks[weeks.length - 1].getTime() + 7 * DAY) return null
  const i = weeks.findIndex(w => now < w.getTime() + 7 * DAY)
  return { week: i + 1, holiday: now < weeks[i].getTime() }
}

const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "2 Nov to 18 Dec": first Monday to last Friday. */
export function weekDates(weeks: Date[], start: number, end: number): string {
  const friday = new Date(weeks[end - 1].getTime() + 4 * DAY)
  return `${DAY_MONTH.format(weeks[start - 1])} to ${DAY_MONTH.format(friday)}`
}

/** Months along the top of the year strip, each at the first week that starts in it. */
export function monthMarks(weeks: Date[]): { week: number; label: string }[] {
  const month = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' })
  // A week that starts on a Monday belongs to the month most of its days fall in
  const label = (d: Date) => month.format(new Date(d.getTime() + 2 * DAY))
  return weeks
    .map((d, i) => ({ week: i + 1, label: label(d) }))
    .filter((m, i, all) => i === 0 || all[i - 1].label !== m.label)
}

/** True where a holiday falls just before this week. */
export function afterHoliday(weeks: Date[], week: number): boolean {
  return week > 1 && weeks[week - 1].getTime() - weeks[week - 2].getTime() > 7 * DAY
}
