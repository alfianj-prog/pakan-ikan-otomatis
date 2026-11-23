import { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useConfig } from '../../hooks/useConfig'
import { sendCommand, getSuccessToast } from '../../lib/commands'
import { formatCountdown } from '../../lib/format'
import { validateScheduleGap } from '../../lib/validation'
import type { DeviceStatus, ScheduleItem } from '../../types/database'

function timeToSeconds(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h ?? 0) * 3600 + (m ?? 0) * 60
}

function nextCountdown(schedules: ScheduleItem[], nowEpoch: number): { label: string; seconds: number; time: string; gram: number } | null {
  if (!nowEpoch) return null
  const now = new Date((nowEpoch + 7 * 3600) * 1000)
  const nowSec = now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()

  let best: { label: string; seconds: number; time: string; gram: number } | null = null

  schedules.forEach((s, i) => {
    if (!s.e) return
    const sSec = timeToSeconds(s.t)
    let diff = sSec - nowSec
    if (diff < 0) diff += 86400
    if (!best || diff < best.seconds) {
      best = { label: `Jadwal ${i + 1}`, seconds: diff, time: s.t, gram: s.g }
    }
  })

  return best
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
}

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
}

export default function JadwalPage() {
  const { status, connected } = useOutletContext<{ status: DeviceStatus; connected: boolean }>()
  const { schedule } = useConfig()
  const [local, setLocal] = useState<ScheduleItem[]>([])
  const [dirty, setDirty] = useState(false)
  const [countdown, setCountdown] = useState('')
  const [nextInfo, setNextInfo] = useState<{ label: string; time: string; gram: number } | null>(null)

  useEffect(() => {
    setLocal(schedule.map((s) => ({ ...s })))
    setDirty(false)
  }, [schedule])

  const updateCountdown = useCallback(() => {
    const info = nextCountdown(local, status.epoch)
    if (info) {
      setCountdown(formatCountdown(info.seconds))
      setNextInfo({ label: info.label, time: info.time, gram: info.gram })
    } else {
      setCountdown('--:--:--')
      setNextInfo(null)
    }
  }, [local, status.epoch])

  useEffect(() => {
    updateCountdown()
    const id = setInterval(updateCountdown, 1000)
    return () => clearInterval(id)
  }, [updateCountdown])

  function updateItem(index: number, patch: Partial<ScheduleItem>) {
    setLocal((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
    setDirty(true)
  }

  const s0 = local[0]
  const s1 = local[1]
  const gapError = local.length >= 2 && s0 && s1 ? validateScheduleGap(s0.t, s0.e, s1.t, s1.e) : null

  function handleSave() {
    if (gapError) return
    sendCommand({
      type: 'schedule',
      payload: { items: local },
      onSuccess: () => {
        setDirty(false)
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('schedule', {}), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: err, type: 'bad' } }))
      },
    })
  }

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto flex flex-col gap-gutter-lg"
    >
      <motion.section
        variants={fadeUp}
        aria-label="Jadwal berikutnya"
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {nextInfo?.label ?? 'Jadwal'}
          </span>
          <motion.span
            key={countdown}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
            className="font-headline text-display-lg-mobile sm:text-display-lg text-light-primary dark:text-dark-primary tabular-nums"
          >
            {countdown}
          </motion.span>
        </div>
        {nextInfo && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="flex items-center gap-gutter-lg"
          >
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Jam</span>
              <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">{nextInfo.time}</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Berat</span>
              <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">{nextInfo.gram} g</span>
            </div>
          </motion.div>
        )}
      </motion.section>

      <motion.section variants={fadeUp} aria-label="Daftar jadwal" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        {local.map((item, i) => (
          <motion.article
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.1, duration: 0.4, ease: 'easeOut' as const }}
            whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className="h-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md"
          >
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Jadwal {i + 1}</h2>
              <input
                type="checkbox"
                checked={item.e}
                onChange={(e) => updateItem(i, { e: e.target.checked })}
                aria-label={`Aktifkan Jadwal ${i + 1}`}
                className="w-5 h-5 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary bg-light-surface dark:bg-dark-surface focus:ring-0"
              />
            </header>
            <div className="grid grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Jam</span>
                <input
                  type="time"
                  value={item.t}
                  onChange={(e) => updateItem(i, { t: e.target.value })}
                  className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Gram</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={item.g}
                  onChange={(e) => updateItem(i, { g: Number(e.target.value) || 0 })}
                  className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change"
                />
              </label>
            </div>
          </motion.article>
        ))}
      </motion.section>

      {gapError && (
        <motion.p
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="font-label text-label-sm text-bad dark:text-dark-error"
        >
          {gapError}
        </motion.p>
      )}

      <motion.div variants={fadeUp} className="flex justify-end">
        <motion.button
          whileHover={connected && dirty && !gapError ? { scale: 1.03 } : {}}
          whileTap={connected && dirty && !gapError ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleSave}
          disabled={!connected || !dirty || !!gapError}
          className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50 disabled:pointer-events-none transition-all duration-state-change"
        >
          <span>Simpan</span>
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
