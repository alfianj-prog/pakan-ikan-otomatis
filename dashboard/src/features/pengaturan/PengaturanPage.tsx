import { useState, useEffect } from 'react'
import { useOutletContext, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useConfig } from '../../hooks/useConfig'
import { useThemeStore } from '../../stores/themeStore'
import { useAuthStore } from '../../stores/authStore'
import { sendCommand, getSuccessToast } from '../../lib/commands'
import { signOut } from 'firebase/auth'
import { auth } from '../../lib/firebase'
import { Icon } from '../../components/Icon'
import type { DeviceStatus } from '../../types/database'
import type { ThemeMode } from '../../types/theme'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
}

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
}

export default function PengaturanPage() {
  const navigate = useNavigate()
  const { status, connected } = useOutletContext<{ status: DeviceStatus; connected: boolean }>()
  const { settings } = useConfig()
  const { mode, setMode } = useThemeStore()
  const { setUser } = useAuthStore()

  const [phMin, setPhMin] = useState(settings.phMin)
  const [phMax, setPhMax] = useState(settings.phMax)
  const [tMin, setTMin] = useState(settings.tMin)
  const [tMax, setTMax] = useState(settings.tMax)

  const [cal1, setCal1] = useState(7.0)
  const [cal2, setCal2] = useState(4.0)

  useEffect(() => {
    setPhMin(settings.phMin)
    setPhMax(settings.phMax)
    setTMin(settings.tMin)
    setTMax(settings.tMax)
  }, [settings])

  function handleSaveLimits() {
    sendCommand({
      type: 'settings',
      payload: { phMin, phMax, tMin, tMax, phHy: settings.phHy, tHy: settings.tHy },
      onSuccess: () => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('settings', {}), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: err, type: 'bad' } }))
      },
    })
  }

  function handleCal(point: number) {
    const val = point === 1 ? cal1 : cal2
    sendCommand({
      type: 'cal',
      payload: { point, value: val },
      onSuccess: () => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('cal', { point }), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: err, type: 'bad' } }))
      },
    })
  }

  function handleCalReset() {
    sendCommand({
      type: 'cal',
      payload: { reset: true },
      onSuccess: () => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('cal', { reset: true }), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: err, type: 'bad' } }))
      },
    })
  }

  async function handleLogout() {
    try {
      if (!IS_SIM) {
        await signOut(auth)
      }
    } catch (e) {
      console.error(e)
    }
    setUser(null, null)
    navigate('/login', { replace: true })
  }

  const themeButtons: { label: string; value: ThemeMode }[] = [
    { label: 'Terang', value: 'light' },
    { label: 'Gelap', value: 'dark' },
    { label: 'Otomatis', value: 'auto' },
  ]

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start"
    >
      <motion.article variants={fadeUp} whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }} className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Tampilan</h2>
        <div className="relative grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container">
          {themeButtons.map((btn) => (
            <button
              key={btn.value}
              type="button"
              onClick={() => setMode(btn.value)}
              className={`relative z-10 min-h-[44px] rounded font-label text-label-sm transition-colors duration-state-change ${
                mode === btn.value
                  ? 'text-light-on-surface dark:text-dark-on-surface'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {mode === btn.value && (
                <motion.div
                  layoutId="theme-pill"
                  className="absolute inset-0 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-high"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative z-10">{btn.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Ukuran</span>
          <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">Normal</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Animasi</span>
          <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">Penuh</span>
        </div>
      </motion.article>

      <motion.article variants={fadeUp} whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }} className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Batas Air</h2>
        <div className="grid grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">pH Min</span>
            <input type="number" step="0.1" value={phMin} onChange={(e) => setPhMin(Number(e.target.value))} className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">pH Max</span>
            <input type="number" step="0.1" value={phMax} onChange={(e) => setPhMax(Number(e.target.value))} className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Suhu Min</span>
            <input type="number" step="0.5" value={tMin} onChange={(e) => setTMin(Number(e.target.value))} className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Suhu Max</span>
            <input type="number" step="0.5" value={tMax} onChange={(e) => setTMax(Number(e.target.value))} className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change" />
          </label>
        </div>
        <footer className="flex justify-end">
          <motion.button whileHover={connected ? { scale: 1.03 } : {}} whileTap={connected ? { scale: 0.97 } : {}} type="button" onClick={handleSaveLimits} disabled={!connected} className="min-h-[44px] px-gutter-lg rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50 disabled:pointer-events-none transition-all duration-state-change">
            <span>Simpan</span>
          </motion.button>
        </footer>
      </motion.article>

      <motion.article variants={fadeUp} whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }} className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Kalibrasi pH</h2>
          <motion.span
            key={status.ph_v}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
            className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums"
          >
            {status.ph_v.toFixed(2)} V
          </motion.span>
        </header>
        <div className="grid grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Titik 1</span>
            <input type="number" step="0.01" value={cal1} onChange={(e) => setCal1(Number(e.target.value))} className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Titik 2</span>
            <input type="number" step="0.01" value={cal2} onChange={(e) => setCal2(Number(e.target.value))} className="min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors duration-state-change" />
          </label>
        </div>
        <footer className="flex flex-wrap gap-gutter-sm">
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={() => handleCal(1)} disabled={!connected} className="flex-1 min-h-[44px] px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-lg text-light-on-surface dark:text-dark-on-surface disabled:opacity-50 transition-colors duration-state-change">Titik 1</motion.button>
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={() => handleCal(2)} disabled={!connected} className="flex-1 min-h-[44px] px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-lg text-light-on-surface dark:text-dark-on-surface disabled:opacity-50 transition-colors duration-state-change">Titik 2</motion.button>
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={handleCalReset} disabled={!connected} className="min-h-[44px] px-gutter-md rounded bg-bad text-on-bad font-label text-label-lg disabled:opacity-50 transition-colors duration-state-change">Reset</motion.button>
        </footer>
      </motion.article>

      <motion.article variants={fadeUp} whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }} className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Perangkat</h2>
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">IP</span>
            <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">{status.ip || '—'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Jaringan</span>
            <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">{status.ssid || '—'}</span>
          </div>
        </div>
        <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-lg rounded border border-bad/30 dark:border-dark-error/30 font-label text-label-lg text-bad dark:text-dark-error bg-bad-soft/20 dark:bg-dark-error-container/20 hover:bg-bad-soft/50 dark:hover:bg-dark-error-container/40 transition-colors duration-state-change"
          >
            <Icon name="logout" className="text-[18px]" />
            <span>Keluar (Log Out)</span>
          </motion.button>
        </footer>
      </motion.article>
    </motion.div>
  )
}
