import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
}

export default function Card({ title, children, className = '' }: CardProps) {
  return (
    <div
      className={`
        rounded-[var(--radius-md)]
        border border-[var(--border)]
        bg-[var(--surface)]
        p-[var(--space-4)]
        shadow-[var(--shadow-1)]
        ${className}
      `.trim()}
    >
      {title && (
        <h3 className="mb-3 text-sm font-medium text-[var(--text-muted)]">
          {title}
        </h3>
      )}
      {children}
    </div>
  )
}
