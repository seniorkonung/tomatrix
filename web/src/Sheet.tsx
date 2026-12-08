import type { ReactNode } from 'react'

// Нижняя панель на подложке; нажатие на подложку закрывает её. Вложенную панель рисуют рядом, а не внутри:
// нажатие на её подложку не должно закрывать и эту. Высоту задаёт className
export function Sheet({ onClose, className = 'max-h-[90dvh]', children }: { onClose: () => void; className?: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 mx-auto flex max-w-xl flex-col justify-end bg-black/30" onClick={onClose}>
      <div className={`flex flex-col rounded-t-3xl bg-white pb-[max(1rem,env(safe-area-inset-bottom))] ${className}`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
