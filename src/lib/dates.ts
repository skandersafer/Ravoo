const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const DAY_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
]
const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]
const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

export function startOfWeek(date = new Date()) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (copy.getDay() + 6) % 7 // Monday = 0
  copy.setDate(copy.getDate() - offset)
  return copy
}

export function addDays(date: Date, amount: number) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  copy.setDate(copy.getDate() + amount)
  return copy
}

/** "Mon 17" — the label format used by the appointments.day column. */
export function dayLabel(date: Date) {
  return `${DAY_SHORT[date.getDay()]} ${date.getDate()}`
}

export function getWeekDays(reference = new Date()) {
  const monday = startOfWeek(reference)
  return Array.from({ length: 7 }, (_, i) => dayLabel(addDays(monday, i)))
}

export function getTodayLabel(reference = new Date()) {
  return dayLabel(reference)
}

/** Returns the date for a "Mon 17" label inside the current week. */
export function dateForDayLabel(label: string, reference = new Date()) {
  const match = /^([A-Za-z]{3})\s+(\d{1,2})$/.exec(label.trim())
  if (!match) return null
  const day = Number(match[2])
  const monday = startOfWeek(reference)
  for (let i = 0; i < 7; i++) {
    const candidate = addDays(monday, i)
    if (candidate.getDate() === day) return candidate
  }
  return null
}

export function formatLongDate(label: string, reference = new Date()) {
  const date = dateForDayLabel(label, reference)
  if (!date) return label
  return `${DAY_LONG[date.getDay()]}, ${MONTH_LONG[date.getMonth()]} ${date.getDate()}`
}

export function weekDayName(label: string, reference = new Date()) {
  const date = dateForDayLabel(label, reference)
  return date ? DAY_LONG[date.getDay()] : ""
}

export function monthTitle(reference = new Date()) {
  return `${MONTH_LONG[reference.getMonth()]} ${reference.getFullYear()}`
}

export function monthLabel(date: Date) {
  return `${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`
}

export function toISODate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export function formatISODate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "")
  if (!match) return value
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return monthLabel(date)
}

export type MonthCell = {
  key: string
  day: number | null
  label: string | null
  isToday: boolean
}

export function getMonthGrid(reference = new Date()): MonthCell[] {
  const year = reference.getFullYear()
  const month = reference.getMonth()
  const first = new Date(year, month, 1)
  const leading = (first.getDay() + 6) % 7
  const totalDays = new Date(year, month + 1, 0).getDate()
  const cells: MonthCell[] = []

  for (let i = 0; i < leading; i++) {
    cells.push({ key: `pad-${i}`, day: null, label: null, isToday: false })
  }
  for (let day = 1; day <= totalDays; day++) {
    const date = new Date(year, month, day)
    cells.push({
      key: `day-${day}`,
      day,
      label: dayLabel(date),
      isToday:
        date.getDate() === reference.getDate() &&
        date.getMonth() === reference.getMonth() &&
        date.getFullYear() === reference.getFullYear(),
    })
  }
  return cells
}

export function to24h(time: string) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((time || "").trim())
  if (!match) return time
  let hour = Number(match[1])
  const minutes = match[2]
  const period = match[3]?.toUpperCase()
  if (period === "PM" && hour < 12) hour += 12
  if (period === "AM" && hour === 12) hour = 0
  return `${String(hour).padStart(2, "0")}:${minutes}`
}

export function to12h(time: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec((time || "").trim())
  if (!match) return time
  let hour = Number(match[1])
  const minutes = match[2]
  const period = hour >= 12 ? "PM" : "AM"
  hour = hour % 12 || 12
  return `${hour}:${minutes} ${period}`
}

/** Builds 12h appointment slots between two HH:MM:SS values. */
export function buildSlots(start: string, end: string, stepMinutes = 45) {
  const parse = (value: string) => {
    const [h, m] = value.split(":").map(Number)
    return h * 60 + (m || 0)
  }
  const from = parse(start)
  const to = parse(end)
  const slots: string[] = []
  for (let minutes = from; minutes + stepMinutes <= to; minutes += stepMinutes) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)
  }
  return slots
}

export function parseCoord(value: unknown) {
  if (value === null || value === undefined || value === "") return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export function distanceKm(
  aLat: unknown,
  aLng: unknown,
  bLat: unknown,
  bLng: unknown,
) {
  const lat1 = parseCoord(aLat)
  const lng1 = parseCoord(aLng)
  const lat2 = parseCoord(bLat)
  const lng2 = parseCoord(bLng)
  if (lat1 === null || lng1 === null || lat2 === null || lng2 === null) {
    return null
  }
  const toRad = (value: number) => (value * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10
}

export const TUNIS_CENTER = { lat: 36.8065, lng: 10.1815 }
