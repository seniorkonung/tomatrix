import { useRef } from 'react'
import { addDays, dayLabel, isoDay, parseIsoDay } from './periods'

const arrowClass = 'flex size-9 items-center justify-center rounded-full text-stone-500 disabled:opacity-30'

// День стрелками или выбором даты системы; будущие дни не выбираются
export function DayPicker({ day, today, onChange }: { day: Date; today: Date; onChange: (day: Date) => void }) {
  const dateInput = useRef<HTMLInputElement>(null)
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label="Предыдущий день" className={arrowClass} onClick={() => onChange(addDays(day, -1))}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      {/* Нажатие открывает выбор даты системы: так быстрее уйти далеко в прошлое */}
      <button type="button" className="relative rounded-xl px-2 py-1.5 font-semibold whitespace-nowrap" onClick={() => dateInput.current?.showPicker()}>
        {dayLabel(day, today)}
        <input
          ref={dateInput}
          type="date"
          tabIndex={-1}
          aria-hidden
          max={isoDay(today)}
          value={isoDay(day)}
          onChange={(e) => {
            if (!e.target.value) return
            const picked = parseIsoDay(e.target.value)
            onChange(picked > today ? today : picked)
          }}
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      </button>
      <button type="button" aria-label="Следующий день" className={arrowClass} disabled={day >= today} onClick={() => onChange(addDays(day, 1))}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  )
}
