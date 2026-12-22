import { defaultFirstDay } from './schoolYear'

// Schools start on different days and the database has nowhere to keep that yet, so the
// teacher's correction is remembered in this browser, one date per academic year.
const key = (academicYear: string) => `wb_first_day_${academicYear}`

export function firstDayFor(academicYear: string): string {
  try {
    const saved = localStorage.getItem(key(academicYear))
    if (saved && !Number.isNaN(Date.parse(saved))) return saved
  } catch { /* storage can be blocked: use the usual date */ }
  return defaultFirstDay(academicYear)
}

export function saveFirstDay(academicYear: string, day: string) {
  try { localStorage.setItem(key(academicYear), day) } catch { /* shown for this visit only */ }
}
