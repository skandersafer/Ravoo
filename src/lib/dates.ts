const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const LONG = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const startOfDay = (date: Date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

const startOfWeek = (date: Date) => {
  const copy = startOfDay(date)
  const offset = (copy.getDay() + 6) % 7 // Monday = 0
  copy.setDate(copy.getDate() - offset)
  return copy
}

const addDays = (date: Date, days: number) => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

const label = (date: Date) =>
  `${SHORT[(date.getDay() + 6) % 7]} ${date.getDate()}`

export const weekDates = Array.from({ length: 7 }, (_, index) =>
  addDays(startOfWeek(new Date()), index),
)

/** Labels like ["Mon 3", "Tue 4", ...] for the current week. */
export const weekDays = weekDates.map(label)
export const todayLabel = label(new Date())
export const todayIndex = Math.max(0, weekDays.indexOf(todayLabel))

/** Time-of-day greeting, e.g. "GOOD MORNING". */
export const greeting = (date = new Date()) => {
  const hour = date.getHours()
  if (hour < 12) return 'GOOD MORNING'
  if (hour < 18) return 'GOOD AFTERNOON'
  return 'GOOD EVENING'
}

export const headerDate = (() => {
  const now = new Date()
  return `${LONG[(now.getDay() + 6) % 7].toUpperCase()}, ${MONTHS[
    now.getMonth()
  ].toUpperCase()} ${now.getDate()}`
})()

export const dayNumber = (day: string) => day.split(' ')[1] || ''
export const dayShort = (day: string) => (day.split(' ')[0] || '').toUpperCase()

/** "Mon 3" label for an arbitrary date. */
export const dateLabel = (date: Date) => label(date)

/** "Tuesday, November 4" for an arbitrary date. */
export const monthLabel = (date: Date) =>
  `${LONG[(date.getDay() + 6) % 7]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`

export const monthTitle = (date: Date) =>
  `${MONTHS[date.getMonth()]} ${date.getFullYear()}`

export const daysInMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()

/** Monday-based index (0-6) of the first day of the month. */
export const monthStartOffset = (date: Date) =>
  (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + 6) % 7

export const weekdayName = (day: string) => {
  const index = SHORT.indexOf(day.split(' ')[0])
  return index >= 0 ? LONG[index] : ''
}

/** "Tue 4" -> "Tuesday, November 4" (best-effort, uses this week's dates). */
export const longDay = (day: string) => {
  const index = weekDays.indexOf(day)
  const date = index >= 0 ? weekDates[index] : new Date()
  return `${LONG[(date.getDay() + 6) % 7]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`
}

/** "4:30 PM", "16:30" or "16:30:00" -> minutes since midnight (-1 when unparsable). */
export const toMinutes = (time: string) => {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?$/i)
  if (!match) return -1
  const [, rawHour, rawMinute, period] = match
  let hour = Number(rawHour) % 24
  if (period) {
    if (/PM/i.test(period) && hour < 12) hour += 12
    if (/AM/i.test(period) && hour === 12) hour = 0
  }
  return hour * 60 + Number(rawMinute)
}

/** "4:30 PM" -> "16:30" */
export const to24h = (time: string) => {
  const [clock, period] = time.split(' ')
  const [hour, minute] = clock.split(':').map(Number)
  const normalized =
    period === 'AM' ? hour % 12 : period === 'PM' ? (hour % 12) + 12 : hour
  return `${String(normalized).padStart(2, '0')}:${String(minute).padStart(
    2,
    '0',
  )}`
}

/** "16:30" -> "4:30 PM" */
export const to12h = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h)) return time
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${String(m ?? 0).padStart(2, '0')} ${period}`
}

export const byTime = (a: { time: string }, b: { time: string }) =>
  a.time.localeCompare(b.time)
