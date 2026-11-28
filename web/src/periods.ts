export type Unit = 'day' | 'week' | 'month' | 'year'

export function startOfDay(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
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
    case 'week': {
      const monday = startOfWeek(today)
      return range(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset * 7), new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset * 7 + 7))
    }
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
