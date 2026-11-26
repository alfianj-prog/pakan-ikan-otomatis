import { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useConfig } from '../../hooks/useConfig'
import { sendCommand, getSuccessToast } from '../../lib/commands'
import { formatCountdown } from '../../lib/format'
import { validateScheduleGap } from '../../lib/validation'
import { Icon } from '../../components/Icon'
import type { DeviceStatus, ScheduleItem } from '../../types/database'

function timeToSeconds(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h ?? 0) * 3600 + (m ?? 0) * 60
}

function getWibSecondsNow(): number {
  const now = new Date()
  const utcHours = now.getUTCHours()
  const utcMinutes = now.getUTCMinutes()
  const utcSeconds = now.getUTCSeconds()
  const wibHours = (utcHours + 7) % 24
  return wibHours * 3600 + utcMinutes * 60 + utcSeconds
}

function getNextScheduleCountdown(schedules: ScheduleItem[]): { label: string; seconds: number; time: string; gram: number } | null {
  const nowSec = getWibSecondsNow()
  let best: { label: string; seconds: number; time: string; gram: number } | null = null

  schedules.forEach((s, i) => {
    if (!s.e) return
    const sSec = timeToSeconds(s.t)
    let diff = sSec - nowSec
    if (diff <= 0) diff += 86400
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
  const { connected } = useOutletContext<{ status: DeviceStatus; connected: boolean }>()
  const { schedule } = useConfig()
  const [local, setLocal] = useState<ScheduleItem[]>([])
  const [dirty, setDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [countdown, setCountdown] = useState('--:--:--')
  const [nextInfo, setNextInfo] = useState<{ label: string; time: string; gram: number } | null>(null)

  useEffect(() => {
    setLocal(schedule.map((s) => ({ ...s })))
    setDirty(false)
  }, [schedule])

  const tickCountdown = useCallback(() => {
    const info = getNextScheduleCountdown(local)
    if (info) {
      setCountdown(formatCountdown(info.seconds))
      setNextInfo({ label: info.label, time: info.time, gram: info.gram })
    } else {
      setCountdown('--:--:--')
      setNextInfo(null)
    }
  }, [local])

  useEffect(() => {
    tickCountdown()
    const id = setInterval(tickCountdown, 1000)
    return () => clearInterval(id)
  }, [tickCountdown])

  function updateItem(index: number, patch: Partial<ScheduleItem>) {
    setLocal((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
    setDirty(true)
  }

  function handleReset() {
    setLocal(schedule.map((s) => ({ ...s })))
    setDirty(false)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Perubahan jadwal dibatalkan', type: 'info' } })
    )
  }

  const s0 = local[0]
  const s1 = local[1]
  const gapError = local.length >= 2 && s0 && s1 ? validateScheduleGap(s0.t, s0.e, s1.t, s1.e) : null

  function handleSave() {
    if (gapError) return
    setIsSaving(true)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Mengirim jadwal ke alat...', type: 'info' } })
    )

    sendCommand({
      type: 'schedule',
      payload: { items: local },
      onSuccess: () => {
        setIsSaving(false)
        setDirty(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('schedule', {}), type: 'ok' } })
        )
      },
      onError: (err) => {
        setIsSaving(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto flex flex-col gap-3.5 sm:gap-gutter-lg"
    >
      {/* Kartu Hitung Mundur Realtime */}
      <motion.section
        variants={fadeUp}
        aria-label="Jadwal berikutnya"
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md"
      >
        <div className="flex flex-col gap-1 sm:gap-gutter-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary animate-pulse" />
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
              Hitung Mundur {nextInfo?.label ?? 'Pakan Berikutnya'}
            </span>
          </div>
          <span className="font-headline text-2xl sm:text-display-lg text-light-primary dark:text-dark-primary tabular-nums tracking-tight font-bold">
            {countdown}
          </span>
          <span className="text-[11px] text-light-on-surface-variant/70 dark:text-dark-on-surface-variant/70">
            Realtime per detik (WIB)
          </span>
        </div>
        {nextInfo ? (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4 sm:gap-gutter-lg bg-light-surface-container-low dark:bg-dark-surface-container p-2.5 sm:p-3 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
          >
            <div className="flex flex-col">
              <span className="font-label text-[11px] sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Jam Pakan</span>
              <span className="font-mono text-sm sm:text-mono-lg font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">{nextInfo.time} WIB</span>
            </div>
            <div className="h-7 w-px bg-light-outline-variant dark:bg-dark-outline-variant" />
            <div className="flex flex-col">
              <span className="font-label text-[11px] sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Porsi</span>
              <span className="font-mono text-sm sm:text-mono-lg font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">{nextInfo.gram} g</span>
            </div>
          </motion.div>
        ) : (
          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
            Semua jadwal dinonaktifkan
          </div>
        )}
      </motion.section>

      {/* Daftar Item Jadwal */}
      <motion.section variants={fadeUp} aria-label="Daftar jadwal" className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-gutter-lg items-stretch">
        {local.map((item, i) => (
          <motion.article
            key={i}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.1, duration: 0.35, ease: 'easeOut' as const }}
            whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className={`h-full rounded-lg border bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col gap-3 sm:gap-gutter-md transition-colors ${
              item.e
                ? 'border-light-primary/40 dark:border-dark-primary/40'
                : 'border-light-outline-variant dark:border-dark-outline-variant opacity-75'
            }`}
          >
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="schedule" className="text-light-primary dark:text-dark-primary text-lg" />
                <h2 className="font-title text-sm sm:text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">Jadwal {i + 1}</h2>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-label">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.e ? 'Aktif' : 'Nonaktif'}
                </span>
                <input
                  type="checkbox"
                  checked={item.e}
                  onChange={(e) => updateItem(i, { e: e.target.checked })}
                  aria-label={`Aktifkan Jadwal ${i + 1}`}
                  className="w-5 h-5 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary bg-light-surface dark:bg-dark-surface focus:ring-0 cursor-pointer"
                />
              </label>
            </header>
            <div className="grid grid-cols-2 gap-3 sm:gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Jam Pakan</span>
                <input
                  type="time"
                  value={item.t}
                  onChange={(e) => updateItem(i, { t: e.target.value })}
                  className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Berat (Gram)</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={item.g}
                  onChange={(e) => updateItem(i, { g: Number(e.target.value) || 0 })}
                  className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change"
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
          className="font-label text-xs sm:text-label-sm text-bad dark:text-dark-error bg-bad-soft/30 dark:bg-dark-error-container/20 p-2.5 rounded border border-bad/30"
        >
          {gapError}
        </motion.p>
      )}

      {/* Tombol Aksi */}
      <motion.div variants={fadeUp} className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-gutter-md pt-1">
        {dirty && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleReset}
            className="w-full sm:w-auto inline-flex items-center justify-center min-h-[40px] sm:min-h-[44px] px-5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-xs sm:text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors"
          >
            <span>Batal / Reset</span>
          </motion.button>
        )}
        <motion.button
          whileHover={connected && dirty && !gapError && !isSaving ? { scale: 1.02 } : {}}
          whileTap={connected && dirty && !gapError && !isSaving ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleSave}
          disabled={!connected || !dirty || !!gapError || isSaving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] px-6 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-xs sm:text-label-lg font-semibold disabled:opacity-50 disabled:pointer-events-none transition-all shadow-sm"
        >
          <Icon name="save" className="text-base" />
          <span>{isSaving ? 'Menyimpan...' : 'Simpan Jadwal'}</span>
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
