export type Unit = 'day' | 'week' | 'month' | 'year'

export function startOfDay(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export const addDays = (day: Date, days: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days)

const pad = (n: number) => String(n).padStart(2, '0')

// Дата как ГГГГ-ММ-ДД: значение поля выбора даты и ключ ночи сна
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function parseIsoDay(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Сутки начинаются в 3 часа ночи: помидоры после полуночи — ещё прошедший день, а не новый
export const DAY_START_HOUR = 3

// Дата, к которой относится момент: полночь этой даты; до 3 ночи — ещё предыдущая
export function dayOf(moment: Date) {
  const day = startOfDay(moment)
  return moment.getHours() < DAY_START_HOUR ? new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1) : day
}

// Момент, когда начинаются сутки даты
export function dayStartAt(day: Date) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), DAY_START_HOUR)
}

// Неделя начинается с понедельника
export function startOfWeek(now: Date) {
  const day = startOfDay(now)
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7))
  return day
}

// Неделя, в которую попадает дата: [start, end) с границами в начале суток
export function weekOf(day: Date) {
  const monday = startOfWeek(day)
  return { start: dayStartAt(monday), end: dayStartAt(addDays(monday, 7)) }
}

// Начало периода для миграции версии 2, когда у занятий были цели на день или неделю
export function periodStart(period: 'day' | 'week', now: Date) {
  return (period === 'day' ? startOfDay(now) : startOfWeek(now)).getTime()
}

// Календарный период со сдвигом от текущего: [start, end). Границы — в начале суток, в 3 часа ночи
export function periodOf(unit: Unit, offset: number, now: Date) {
  const today = dayOf(now)
  const y = today.getFullYear()
  const m = today.getMonth()
  const d = today.getDate()
  const range = (from: Date, to: Date) => ({ start: dayStartAt(from), end: dayStartAt(to) })
  switch (unit) {
    case 'day':
      return range(new Date(y, m, d + offset), new Date(y, m, d + offset + 1))
    case 'week':
      return weekOf(addDays(today, offset * 7))
    case 'month':
      return range(new Date(y, m + offset, 1), new Date(y, m + offset + 1, 1))
    case 'year':
      return range(new Date(y + offset, 0, 1), new Date(y + offset + 1, 0, 1))
  }
}

const weekdayFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const dayWithYearFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
const monthFormat = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' })

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function periodLabel(unit: Unit, start: Date, end: Date, now: Date) {
  const thisYear = start.getFullYear() === now.getFullYear()
  switch (unit) {
    case 'day':
      return capitalize(weekdayFormat.format(start)) + (thisYear ? '' : ` ${start.getFullYear()}`)
    case 'week': {
      const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1)
      return `${dayFormat.format(start)} – ${(thisYear ? dayFormat : dayWithYearFormat).format(last)}`
    }
    case 'month':
      return capitalize(monthFormat.format(start).replace(' г.', ''))
    case 'year':
      return String(start.getFullYear())
  }
}

const longDayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const longDayWithYearFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

// «Сегодня, 8 декабря», «Вчера, 7 декабря» или просто дата
export function dayLabel(day: Date, today: Date) {
  const diff = Math.round((today.getTime() - day.getTime()) / 86_400_000)
  const date = (day.getFullYear() === today.getFullYear() ? longDayFormat : longDayWithYearFormat).format(day).replace(' г.', '')
  return diff === 0 ? `Сегодня, ${date}` : diff === 1 ? `Вчера, ${date}` : date
}
