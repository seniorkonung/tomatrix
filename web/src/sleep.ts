import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { addDays, isoDay, parseIsoDay } from './periods'

// Ночь сна, записанная примерно. id — день подъёма как ГГГГ-ММ-ДД: одна ночь на день
export type Night = { id: string; sleptAt: number; wokeAt: number }

// Желаемый режим: подъём в минутах от полуночи и длительность сна в минутах
export type SleepGoal = { wake: number; duration: number }

// На сколько минут за ночь план сдвигает отбой к цели
export const SHIFT_STEP = 30

// Отбой и подъём ночи в минутах от полуночи дня подъёма: отбой до полуночи — отрицательный.
// Так время по обе стороны полуночи складывается и сравнивается
export function clockOf(night: Night) {
  const wakeDay = parseIsoDay(night.id)
  const slept = new Date(night.sleptAt)
  const woke = new Date(night.wokeAt)
  return {
    bed: slept.getHours() * 60 + slept.getMinutes() - (slept < wakeDay ? 1440 : 0),
    wake: woke.getHours() * 60 + woke.getMinutes(),
  }
}

// 'ЧЧ:ММ' поля времени в минуты от полуночи
export function parseClock(value: string) {
  const [h, m] = value.split(':').map(Number)
  return h * 60 + m
}

// Минуты от полуночи в 'Ч:ММ', для поля времени — в 'ЧЧ:ММ'
export function formatClock(minutes: number, padHours = false) {
  const m = ((minutes % 1440) + 1440) % 1440
  const h = String(Math.floor(m / 60))
  return `${padHours ? h.padStart(2, '0') : h}:${String(m % 60).padStart(2, '0')}`
}

// Ночь по времени отбоя и подъёма в день подъёма. Отбой с полудня — накануне, раньше полудня — в тот же день
export function nightOf(day: Date, bed: number, wake: number): Night {
  const at = (minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes).getTime()
  return { id: isoDay(day), sleptAt: at(bed >= 720 ? bed - 1440 : bed), wokeAt: at(wake) }
}

// Ночи с подъёмом в [from, to] по дням
export function nightsBetween(nights: Night[], from: Date, to: Date) {
  return nights.filter((n) => n.id >= isoDay(from) && n.id <= isoDay(to))
}

const average = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)

// Средние отбой, подъём и длительность и разброс отбоя — насколько режим постоянен
export function sleepStats(nights: Night[]) {
  if (nights.length === 0) return null
  const clocks = nights.map(clockOf)
  const beds = clocks.map((c) => c.bed)
  return {
    bed: average(beds),
    wake: average(clocks.map((c) => c.wake)),
    duration: average(clocks.map((c) => c.wake - c.bed)),
    spread: Math.max(...beds) - Math.min(...beds),
  }
}

// План на ночь после сегодняшнего дня. Опора — отбой последней ночи за три дня: по более старым нынешний
// режим уже не угадать. Если он дальше от цели, чем на шаг, отбой сдвигается к цели на шаг, а подъём
// следует за ним через длительность сна: весь режим едет к цели. Иначе план — сама цель
export function planTonight(nights: Night[], goal: SleepGoal, today: Date) {
  const target = goal.wake - goal.duration
  const last = nightsBetween(nights, addDays(today, -2), today).sort((a, b) => (a.id < b.id ? 1 : -1))[0]
  const diff = last ? clockOf(last).bed - target : 0
  // tooLate — ложится позже цели, режим едет раньше
  if (Math.abs(diff) <= SHIFT_STEP) return { bed: target, wake: goal.wake, nightsLeft: 0, tooLate: false }
  const bed = clockOf(last).bed - Math.sign(diff) * SHIFT_STEP
  return { bed, wake: bed + goal.duration, nightsLeft: Math.ceil(Math.abs(diff) / SHIFT_STEP), tooLate: diff > 0 }
}

// Все ночи и цель сна; цель null, пока не задана. Ночей немного — сотни за год, — считается в памяти
export function useSleep() {
  const nights = useLiveQuery(() => db.nights.toArray())
  const goal = useLiveQuery(async () => {
    const setting = await db.settings.get('sleepGoal')
    return setting?.id === 'sleepGoal' ? setting.value : null
  })
  return nights && goal !== undefined ? { nights, goal } : undefined
}
