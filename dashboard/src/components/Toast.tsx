import { useEffect, useState, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Icon } from './Icon'

type ToastVariant = 'success' | 'error' | 'info'

interface ToastItem {
  id: string
  message: string
  variant: ToastVariant
}

type Listener = () => void

let toasts: ToastItem[] = []
const listeners = new Set<Listener>()

function emit() {
  listeners.forEach((fn) => fn())
}

let idCounter = 0

export function toast(message: string, variant: ToastVariant = 'info') {
  const id = `toast-${++idCounter}`
  toasts = [...toasts, { id, message, variant }]
  emit()
  setTimeout(() => {
    removeToast(id)
  }, 4000)
}

function removeToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

// Hubungkan CustomEvent('toast') dari seluruh web ke sistem toast
if (typeof window !== 'undefined') {
  window.addEventListener('toast', ((e: CustomEvent<{ message?: string; type?: string }>) => {
    if (!e.detail?.message) return
    const rawType = e.detail.type || 'info'
    const variant: ToastVariant =
      rawType === 'ok' || rawType === 'success'
        ? 'success'
        : rawType === 'bad' || rawType === 'error'
          ? 'error'
          : 'info'
    toast(e.detail.message, variant)
  }) as EventListener)
}

function useToasts() {
  const [, setTick] = useState(0)

  useEffect(() => {
    const listener = () => setTick((t) => t + 1)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  return toasts
}

const variantClasses: Record<ToastVariant, string> = {
  success: 'border-ok/40 bg-ok-soft text-on-ok-soft shadow-ok/10',
  error: 'border-bad/40 bg-bad-soft text-on-bad-soft shadow-bad/10',
  info: 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-black/10',
}

function ToastEntry({ item, onRemove }: { item: ToastItem; onRemove: (id: string) => void }) {
  const dragStartX = useRef(0)

  const handleDragEnd = useCallback(
    (_: unknown, info: { offset: { x: number } }) => {
      if (Math.abs(info.offset.x) > 80) {
        onRemove(item.id)
      }
    },
    [item.id, onRemove],
  )

  const iconName = item.variant === 'success' ? 'check_circle' : item.variant === 'error' ? 'error' : 'info'
  const iconColor =
    item.variant === 'success'
      ? 'text-ok dark:text-emerald-500'
      : item.variant === 'error'
        ? 'text-bad dark:text-red-400'
        : 'text-light-primary dark:text-dark-primary'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.5}
      onDragStart={(_, info) => {
        dragStartX.current = info.point.x
      }}
      onDragEnd={handleDragEnd}
      className={`
        pointer-events-auto
        flex items-center gap-2.5 sm:gap-3
        rounded-lg border px-3.5 py-2.5 sm:px-4 sm:py-3
        font-body text-xs sm:text-body-md
        shadow-lg backdrop-blur-md
        ${variantClasses[item.variant]}
      `.trim()}
    >
      <Icon name={iconName} className={`text-lg sm:text-xl shrink-0 ${iconColor}`} />
      <span className="flex-1 font-medium leading-snug">{item.message}</span>
      <button
        type="button"
        onClick={() => onRemove(item.id)}
        className="shrink-0 rounded p-1 hover:opacity-70 active:scale-95 transition-all text-current"
        aria-label="Tutup notifikasi"
      >
        <Icon name="close" className="text-base sm:text-lg" />
      </button>
    </motion.div>
  )
}

export default function ToastContainer() {
  const items = useToasts()

  return createPortal(
    <div className="pointer-events-none fixed bottom-20 sm:bottom-6 right-3 sm:right-6 z-50 flex flex-col-reverse gap-2 max-w-[calc(100vw-1.5rem)] sm:max-w-sm w-full">
      <AnimatePresence mode="popLayout">
        {items.map((item) => (
          <ToastEntry key={item.id} item={item} onRemove={removeToast} />
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
