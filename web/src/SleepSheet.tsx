import { useState } from 'react'
import { DayPicker } from './DayPicker'
import { db } from './db'
import { formatMinutes } from './format'
import { addDays, isoDay } from './periods'
import { pluralRu } from './plural'
import { Sheet } from './Sheet'
import { clockOf, formatClock, nightOf, nightsBetween, parseClock, planTonight, sleepStats, useSleep, type Night, type SleepGoal } from './sleep'

const weekdayFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric' })
// Длительность сна в цели: от 6 до 10 часов по получасу
const durations = Array.from({ length: 9 }, (_, i) => 360 + i * 30)

// Ночь дня: записанная; иначе как последняя записанная до него — привычки меняются медленно; иначе по цели
function defaultsFor(day: Date, nights: Night[], goal: SleepGoal | null) {
  const own = nights.find((n) => n.id === isoDay(day))
  const before = nights.filter((n) => n.id < isoDay(day)).sort((a, b) => (a.id < b.id ? 1 : -1))[0]
  const night = own ?? before
  const { bed, wake } = night ? clockOf(night) : goal ? { bed: goal.wake - goal.duration, wake: goal.wake } : { bed: -30, wake: 450 }
  return { bed: formatClock(bed, true), wake: formatClock(wake, true) }
}

// Сон: ночь с подъёмом в выбранный день, план на сегодняшнюю ночь, последние 7 ночей и цель
export function SleepSheet({ day, today, onClose }: { day: Date; today: Date; onClose: () => void }) {
  const sleep = useSleep()
  if (!sleep) return null
  return <Form initialDay={day} today={today} nights={sleep.nights} goal={sleep.goal} onClose={onClose} />
}

function Form({ initialDay, today, nights, goal, onClose }: { initialDay: Date; today: Date; nights: Night[]; goal: SleepGoal | null; onClose: () => void }) {
  const [day, setDay] = useState(initialDay)
  const [fields, setFields] = useState(() => defaultsFor(initialDay, nights, goal))
  const [goalWake, setGoalWake] = useState(goal ? formatClock(goal.wake, true) : '')
  const [goalDuration, setGoalDuration] = useState(goal?.duration ?? 480)

  const recorded = nights.some((n) => n.id === isoDay(day))
  const night = fields.bed && fields.wake ? nightOf(day, parseClock(fields.bed), parseClock(fields.wake)) : null
  const duration = night ? (night.wokeAt - night.sleptAt) / 60_000 : 0
  const valid = duration > 0 && duration <= 20 * 60

  function pickDay(next: Date) {
    setDay(next)
    setFields(defaultsFor(next, nights, goal))
  }

  async function save() {
    if (!night || !valid) return
    await db.nights.put(night)
    onClose()
  }

  async function remove() {
    await db.nights.delete(isoDay(day))
    onClose()
  }

  // Цель сохраняется сразу, как только задан подъём
  function saveGoal(wake: string, minutes: number) {
    setGoalWake(wake)
    setGoalDuration(minutes)
    if (wake) void db.settings.put({ id: 'sleepGoal', value: { wake: parseClock(wake), duration: minutes } })
  }

  const inputClass = 'w-full rounded-2xl bg-stone-100 px-3 py-2 text-lg tabular-nums outline-none'

  return (
    <Sheet onClose={onClose}>
      <div className="flex items-center justify-between px-5 pt-4">
        <button type="button" className="text-sm text-stone-500" onClick={onClose}>
          Отмена
        </button>
        <h2 className="font-semibold">Сон</h2>
        <button type="button" className="text-sm font-medium text-tomato disabled:text-stone-300" disabled={!valid} onClick={() => void save()}>
          Сохранить
        </button>
      </div>
      <div className="flex justify-center pb-2">
        <DayPicker day={day} today={today} onChange={pickDay} />
      </div>

      <div className="overflow-y-auto px-4 pb-2">
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-stone-500">Заснул</span>
            <input type="time" value={fields.bed} onChange={(e) => setFields({ ...fields, bed: e.target.value })} className={inputClass} />
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs text-stone-500">Проснулся</span>
            <input type="time" value={fields.wake} onChange={(e) => setFields({ ...fields, wake: e.target.value })} className={inputClass} />
          </label>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-sm">
          <span className={valid ? 'text-stone-500' : 'text-amber-700'}>{valid ? `Сон ${formatMinutes(duration)}` : 'Подъём должен быть позже отбоя'}</span>
          {recorded && (
            <button type="button" className="text-red-600" onClick={() => void remove()}>
              Удалить запись
            </button>
          )}
        </div>

        {goal && <Plan nights={nights} goal={goal} today={today} />}
        <Week nights={nights} goal={goal} day={day} />

        <div className="mt-5 mb-1 text-xs text-stone-500">Цель</div>
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-stone-400">Подъём</span>
            <input type="time" value={goalWake} onChange={(e) => saveGoal(e.target.value, goalDuration)} className={inputClass} />
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs text-stone-400">Сон</span>
            <select value={goalDuration} onChange={(e) => saveGoal(goalWake, Number(e.target.value))} className={inputClass}>
              {durations.map((d) => (
                <option key={d} value={d}>
                  {formatMinutes(d)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!goal && <p className="mt-1.5 text-sm text-stone-500">Задайте подъём — приложение построит план, как прийти к режиму</p>}
      </div>
    </Sheet>
  )
}

// Что делать сегодня ночью, чтобы прийти к цели
function Plan({ nights, goal, today }: { nights: Night[]; goal: SleepGoal; today: Date }) {
  const plan = planTonight(nights, goal, today)
  return (
    <div className="mt-4 rounded-2xl bg-indigo-50 p-3 text-sm text-indigo-950">
      <div className="font-medium">
        Сегодня лечь в {formatClock(plan.bed)}, встать в {formatClock(plan.wake)}
      </div>
      <div className="mt-0.5 text-indigo-900/70">
        {plan.nightsLeft === 0
          ? 'Режим в цели — держите его и в выходные'
          : `Шаг ${plan.tooLate ? 'раньше' : 'позже'} — до цели ${plan.nightsLeft} ${pluralRu(plan.nightsLeft, ['ночь', 'ночи', 'ночей'])}. ${
              plan.tooLate ? 'Утром сразу яркий свет, вечером приглушённый' : 'Вечером побольше света, утром поменьше'
            }`}
      </div>
    </div>
  )
}

// Последние 7 ночей до выбранного дня на шкале времени и средние по ним. Пунктир — цель
function Week({ nights, goal, day }: { nights: Night[]; goal: SleepGoal | null; day: Date }) {
  const from = addDays(day, -6)
  const week = nightsBetween(nights, from, day)
  const stats = sleepStats(week)
  const clocks = new Map(week.map((n) => [n.id, clockOf(n)]))
  const marks = goal ? [goal.wake - goal.duration, goal.wake] : []
  const values = [...[...clocks.values()].flatMap((c) => [c.bed, c.wake]), ...marks]
  const lo = values.length ? Math.floor((Math.min(...values) - 30) / 60) * 60 : -120
  const hi = values.length ? Math.ceil((Math.max(...values) + 30) / 60) * 60 : 540
  const x = (minutes: number) => `${((minutes - lo) / (hi - lo)) * 100}%`
  // Подписей шкалы не больше пяти, через целое число часов
  const step = Math.ceil((hi - lo) / 60 / 5) * 60
  const ticks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step)
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i))

  return (
    <div className="mt-4">
      <div className="mb-1 text-xs text-stone-500">7 ночей</div>
      <div className="grid grid-cols-[3.5rem_1fr] gap-x-2 gap-y-1 text-xs">
        <span />
        <div className="relative h-4 text-stone-400">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 tabular-nums" style={{ left: x(t) }}>
              {formatClock(t)}
            </span>
          ))}
        </div>
        {days.map((d) => {
          const c = clocks.get(isoDay(d))
          return [
            <span key={`l${isoDay(d)}`} className="self-center text-stone-500">
              {weekdayFormat.format(d)}
            </span>,
            <div key={isoDay(d)} className="relative h-5 rounded bg-stone-50">
              {marks.map((m) => (
                <span key={m} className="absolute inset-y-0 border-l border-dashed border-tomato/60" style={{ left: x(m) }} />
              ))}
              {c && <span className="absolute inset-y-0.5 rounded bg-indigo-400" style={{ left: x(c.bed), width: `${((c.wake - c.bed) / (hi - lo)) * 100}%` }} />}
            </div>,
          ]
        })}
      </div>
      {stats ? (
        <p className="mt-2 text-sm text-stone-600">
          В среднем отбой {formatClock(stats.bed)}, подъём {formatClock(stats.wake)}, сон {formatMinutes(stats.duration)}.{' '}
          <span className={stats.spread > 60 ? 'text-amber-700' : ''}>Разброс отбоя {formatMinutes(stats.spread)}</span>
        </p>
      ) : (
        <p className="mt-2 text-sm text-stone-400">Ночей за эти дни не записано</p>
      )}
    </div>
  )
}
