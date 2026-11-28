import { projectColors, type Project } from './db'

// Метка проекта. Название бывает длинным — это проект, задача или действие, — поэтому переносится целиком,
// а не обрезается; точка цвета стоит у первой строки
export function ProjectChip({ project, onClick }: { project: Project; onClick?: () => void }) {
  const color = projectColors[project.color % projectColors.length]
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className="inline-flex max-w-full items-start gap-1.5 rounded-2xl px-2.5 py-1 text-left text-sm leading-snug font-medium"
      style={{ background: color.bg, color: color.text }}
    >
      <span className="mt-[0.4rem] size-1.5 shrink-0 rounded-full" style={{ background: color.dot }} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{project.name}</span>
    </Tag>
  )
}
