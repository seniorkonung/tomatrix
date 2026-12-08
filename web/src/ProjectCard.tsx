import { useState } from 'react'
import type { Flow, Project } from './db'
import type { Cell } from './flows'
import { hatch, TOMATO } from './format'
import { ProjectChip } from './ProjectChip'

// Сколько клеток видно без разворота, если их слишком много
const COLLAPSE_OVER = 30
const COLLAPSED = 20

function percent(count: number, total: number) {
  if (count === 0) return ''
  const value = (count / total) * 100
  return value < 1 ? '<1%' : `${Math.round(value)}%`
}

// Проект за период: доля от всех помидоров и по клетке на каждый его помидор в потоках.
// До цели на период недостающие помидоры — пустые клетки: касание добавляет помидор
export function ProjectCard({
  project,
  cells,
  total,
  goal,
  week,
  onEdit,
  onAdd,
  onRemove,
}: {
  project: Project
  // По клетке на каждый помидор проекта, по времени потоков
  cells: Cell<Flow>[]
  // Длина всех потоков за период: время, параллельные проекты в нём один раз
  total: number
  // Цель «не меньше» на показанный период
  goal: number | null
  // Прогресс к цели на неделю, когда показан день
  week: { count: number; goal: number } | null
  onEdit: () => void
  // Помидор только этому проекту: вернуть случайно снятый там же, где его сняли
  onAdd: () => void
  onRemove: (cell: Cell<Flow>) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const count = cells.length
  const missing = goal ? Math.max(0, goal - count) : 0
  const items = count + missing
  const collapsible = items > COLLAPSE_OVER
  const visible = collapsible && !expanded ? COLLAPSED : items
  const shown = cells.slice(0, visible)
  const placeholders = Math.max(0, visible - count)

  return (
    <li className="rounded-2xl bg-white px-4 py-3 shadow-sm">
      {/* Длинное название занимает несколько строк, число и доля остаются вровень с первой */}
      <div className="flex items-start gap-2">
        <span className="min-w-0 flex-1">
          <ProjectChip project={project} onClick={onEdit} />
          {project.status === 'archived' && <span className="ml-2 text-xs text-stone-400">в архиве</span>}
        </span>
        <span className={`shrink-0 pt-0.5 font-medium tabular-nums ${goal && count >= goal ? 'text-green-700' : ''}`}>
          {count}
          {goal && <span className="font-normal text-stone-400">/{goal}</span>}
        </span>
        <span className="w-10 shrink-0 pt-0.5 text-right text-sm leading-6 text-stone-500 tabular-nums">{percent(count, total)}</span>
      </div>
      <div className="mt-2 h-1 rounded-full bg-stone-100">
        <div className="h-full rounded-full bg-tomato" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-10 gap-1">
        {shown.map((cell) => (
          <button
            key={`${cell.flow.id}-${cell.slot}`}
            type="button"
            aria-label={cell.parallel ? 'Снять параллельный помидор' : 'Снять помидор'}
            onClick={() => onRemove(cell)}
            className="aspect-square rounded-md bg-tomato"
            // В этом помидоре шли и другие проекты; у них он заштрихован так же
            style={cell.parallel ? { background: hatch(TOMATO) } : undefined}
          />
        ))}
        {Array.from({ length: placeholders }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Добавить помидор в «${project.name}»`}
            onClick={onAdd}
            className="aspect-square rounded-md border-2 border-dashed border-tomato/40"
          />
        ))}
        {/* Пока видны пустые клетки цели, помидор добавляется ими */}
        {placeholders === 0 && (
          <button
            type="button"
            aria-label={`Добавить помидор в «${project.name}»`}
            onClick={onAdd}
            className="flex aspect-square items-center justify-center rounded-md border-2 border-dashed border-stone-300 text-stone-400"
          >
            +
          </button>
        )}
      </div>
      {collapsible && (
        <button type="button" onClick={() => setExpanded(!expanded)} className="mt-2 w-full py-1 text-sm text-stone-500">
          {expanded ? 'Свернуть' : `Показать все · ещё ${items - COLLAPSED}`}
        </button>
      )}
      {week && (
        <p className={`mt-2 text-xs ${week.count >= week.goal ? 'text-green-700' : 'text-stone-500'}`}>
          За неделю {week.count} из {week.goal}
          {week.count < week.goal && ` · осталось ${week.goal - week.count}`}
        </p>
      )}
    </li>
  )
}
