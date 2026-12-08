import { formatMinutes } from './format'
import { isoDay } from './periods'
import { clockOf, formatClock, planTonight, useSleep } from './sleep'

// Сон на главном экране: ночь с подъёмом в показанный день, а у сегодня — и план на ночь. Нажатие открывает «Сон»
export function SleepCard({ day, today, onOpen }: { day: Date; today: Date; onOpen: () => void }) {
  const sleep = useSleep()
  if (!sleep) return null
  const night = sleep.nights.find((n) => n.id === isoDay(day))
  const clock = night && clockOf(night)
  const plan = sleep.goal && day.getTime() === today.getTime() ? planTonight(sleep.nights, sleep.goal, today) : null
  return (
    <button type="button" onClick={onOpen} className="mt-2 w-full rounded-2xl bg-white px-4 py-2.5 text-left text-sm shadow-sm">
      <span className="flex items-center justify-between gap-2">
        <span className="font-medium">Сон</span>
        {clock ? (
          <span className="tabular-nums text-stone-600">
            {formatClock(clock.bed)} – {formatClock(clock.wake)} · {formatMinutes(clock.wake - clock.bed)}
          </span>
        ) : (
          <span className="text-tomato">Записать</span>
        )}
      </span>
      {plan && (
        <span className="mt-0.5 block text-indigo-900/70">
          Сегодня лечь в {formatClock(plan.bed)}, встать в {formatClock(plan.wake)}
          {plan.nightsLeft > 0 && ` · до цели ${plan.nightsLeft}`}
        </span>
      )}
    </button>
  )
}
