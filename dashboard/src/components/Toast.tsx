import { useEffect, useState, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'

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
  success: 'border-ok bg-ok-soft text-on-ok-soft',
  error: 'border-bad bg-bad-soft text-on-bad-soft',
  info: 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface',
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

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.5}
      onDragStart={(_, info) => {
        dragStartX.current = info.point.x
      }}
      onDragEnd={handleDragEnd}
      className={`
        pointer-events-auto
        flex items-center gap-3
        rounded-lg border px-4 py-3
        font-body text-body-md
        shadow-lg
        ${variantClasses[item.variant]}
      `.trim()}
    >
      <span className="flex-1">{item.message}</span>
      <button
        onClick={() => onRemove(item.id)}
        className="shrink-0 rounded p-1 hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-fast"
        aria-label="Tutup"
      >
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </motion.div>
  )
}

export default function ToastContainer() {
  const items = useToasts()

  return createPortal(
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col-reverse gap-2 max-w-sm w-full">
      <AnimatePresence mode="popLayout">
        {items.map((item) => (
          <ToastEntry key={item.id} item={item} onRemove={removeToast} />
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
