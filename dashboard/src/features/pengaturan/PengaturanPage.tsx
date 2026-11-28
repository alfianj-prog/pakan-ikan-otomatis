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
  const [alertDelaySec, setAlertDelaySec] = useState(settings.alertDelaySec || 30)
  const [stableSec, setStableSec] = useState(settings.stableSec || 10)
  const [isSavingLimits, setIsSavingLimits] = useState(false)

  const [cal1, setCal1] = useState(7.0)
  const [cal2, setCal2] = useState(4.0)
  const [calLoading, setCalLoading] = useState<string | null>(null)

  useEffect(() => {
    setPhMin(settings.phMin)
    setPhMax(settings.phMax)
    setTMin(settings.tMin)
    setTMax(settings.tMax)
    if (settings.alertDelaySec !== undefined) setAlertDelaySec(settings.alertDelaySec)
    if (settings.stableSec !== undefined) setStableSec(settings.stableSec)
  }, [settings])

  function handleSaveLimits() {
    setIsSavingLimits(true)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Menyimpan batas air & respon alarm ke alat...', type: 'info' } })
    )

    sendCommand({
      type: 'settings',
      payload: {
        phMin,
        phMax,
        tMin,
        tMax,
        phHy: settings.phHy,
        tHy: settings.tHy,
        alertDelaySec: Math.max(1, alertDelaySec),
        stableSec: Math.max(1, stableSec),
        valveMaxMin: settings.valveMaxMin,
        apprMin: settings.apprMin,
        realertMin: settings.realertMin,
        buzzer: settings.buzzer,
      },
      onSuccess: () => {
        setIsSavingLimits(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('settings', {}), type: 'ok' } })
        )
      },
      onError: (err) => {
        setIsSavingLimits(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal menyimpan: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  function handleResetLimits() {
    setPhMin(settings.phMin)
    setPhMax(settings.phMax)
    setTMin(settings.tMin)
    setTMax(settings.tMax)
    setAlertDelaySec(settings.alertDelaySec || 30)
    setStableSec(settings.stableSec || 10)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Pengaturan batas air dikembalikan ke awal', type: 'info' } })
    )
  }

  function handleCal(point: number) {
    const val = point === 1 ? cal1 : cal2
    setCalLoading(`point${point}`)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: `Mencatat kalibrasi pH Titik ${point} (${val})...`, type: 'info' } })
    )

    sendCommand({
      type: 'cal',
      payload: { point, value: val },
      onSuccess: () => {
        setCalLoading(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('cal', { point }), type: 'ok' } })
        )
      },
      onError: (err) => {
        setCalLoading(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal kalibrasi: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  function handleCalReset() {
    setCalLoading('reset')
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Mereset nilai kalibrasi pH...', type: 'info' } })
    )

    sendCommand({
      type: 'cal',
      payload: { reset: true },
      onSuccess: () => {
        setCalLoading(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('cal', { reset: true }), type: 'ok' } })
        )
      },
      onError: (err) => {
        setCalLoading(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal reset: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  async function handleLogout() {
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Keluar dari akun...', type: 'info' } })
    )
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
      className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-gutter-lg items-start"
    >
      {/* Kartu Tema / Tampilan */}
      <motion.article
        variants={fadeUp}
        whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col gap-3 sm:gap-gutter-md"
      >
        <div className="flex items-center gap-2">
          <Icon name="palette" className="text-light-primary dark:text-dark-primary text-lg" />
          <h2 className="font-title text-sm sm:text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">Tampilan Tema</h2>
        </div>
        <div className="relative grid grid-cols-3 gap-1 p-1 rounded bg-light-surface-container dark:bg-dark-surface-container">
          {themeButtons.map((btn) => (
            <button
              key={btn.value}
              type="button"
              onClick={() => {
                setMode(btn.value)
                window.dispatchEvent(
                  new CustomEvent('toast', { detail: { message: `Tema diubah ke ${btn.label}`, type: 'info' } })
                )
              }}
              className={`relative z-10 min-h-[38px] sm:min-h-[44px] rounded font-label text-xs sm:text-label-sm font-medium transition-colors duration-state-change ${
                mode === btn.value
                  ? 'text-light-on-surface dark:text-dark-on-surface font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {mode === btn.value && (
                <motion.div
                  layoutId="theme-pill"
                  className="absolute inset-0 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-high shadow-sm"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative z-10">{btn.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
          <span className="font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">Kontras Teks</span>
          <span className="font-label font-medium text-ok dark:text-emerald-400">Tinggi / Jelas</span>
        </div>
      </motion.article>

      {/* Kartu Batas Air & Kecepatan Respon Otomatis */}
      <motion.article
        variants={fadeUp}
        whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col gap-3 sm:gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon name="tune" className="text-light-primary dark:text-dark-primary text-lg" />
            <h2 className="font-title text-sm sm:text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">Ambang Batas & Respon Otomatis</h2>
          </div>
          <button
            type="button"
            onClick={handleResetLimits}
            className="text-xs text-light-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary underline transition-colors"
          >
            Reset
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">pH Minimum</span>
            <input
              type="number"
              step="0.1"
              value={phMin}
              onChange={(e) => setPhMin(Number(e.target.value))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">pH Maksimum</span>
            <input
              type="number"
              step="0.1"
              value={phMax}
              onChange={(e) => setPhMax(Number(e.target.value))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Suhu Min (°C)</span>
            <input
              type="number"
              step="0.5"
              value={tMin}
              onChange={(e) => setTMin(Number(e.target.value))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Suhu Max (°C)</span>
            <input
              type="number"
              step="0.5"
              value={tMax}
              onChange={(e) => setTMax(Number(e.target.value))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
          </label>
          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs sm:text-label-sm font-semibold text-light-primary dark:text-dark-primary">Tunda Alarm (dtk)</span>
              <span className="text-[10px] text-ok dark:text-emerald-400 font-medium">Respon Cepat</span>
            </div>
            <input
              type="number"
              min={1}
              max={600}
              value={alertDelaySec}
              onChange={(e) => setAlertDelaySec(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-primary/50 dark:border-dark-primary/50 bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors font-bold"
            />
            <span className="text-[10.5px] text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80 leading-tight">
              Jeda deteksi sebelum valve buka otomatis (saran: 3-5 dtk agar instan).
            </span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Waktu Stabil (dtk)</span>
            <input
              type="number"
              min={1}
              max={600}
              value={stableSec}
              onChange={(e) => setStableSec(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
            <span className="text-[10.5px] text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80 leading-tight">
              Waktu air harus normal sebelum valve menutup kembali.
            </span>
          </label>
        </div>
        <footer className="flex justify-end pt-1">
          <motion.button
            whileHover={connected && !isSavingLimits ? { scale: 1.02 } : {}}
            whileTap={connected && !isSavingLimits ? { scale: 0.97 } : {}}
            type="button"
            onClick={handleSaveLimits}
            disabled={!connected || isSavingLimits}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] px-6 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-xs sm:text-label-lg font-semibold disabled:opacity-50 disabled:pointer-events-none transition-all shadow-sm"
          >
            <Icon name={isSavingLimits ? 'hourglass_top' : 'save'} className={`text-base ${isSavingLimits ? 'animate-spin' : ''}`} />
            <span>{isSavingLimits ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </motion.button>
        </footer>
      </motion.article>

      {/* Kartu Kalibrasi pH */}
      <motion.article
        variants={fadeUp}
        whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col gap-3 sm:gap-gutter-md"
      >
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon name="science" className="text-light-primary dark:text-dark-primary text-lg" />
            <h2 className="font-title text-sm sm:text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">Kalibrasi pH Sensor</h2>
          </div>
          <span className="font-mono text-xs sm:text-mono-sm font-semibold text-light-primary dark:text-dark-primary tabular-nums">
            {status.ph_v.toFixed(2)} V
          </span>
        </header>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Nilai Buffer Titik 1</span>
            <input
              type="number"
              step="0.01"
              value={cal1}
              onChange={(e) => setCal1(Number(e.target.value))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Nilai Buffer Titik 2</span>
            <input
              type="number"
              step="0.01"
              value={cal2}
              onChange={(e) => setCal2(Number(e.target.value))}
              className="min-h-[40px] sm:min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 font-mono text-xs sm:text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 focus:outline-none transition-colors"
            />
          </label>
        </div>
        <footer className="grid grid-cols-3 gap-2 pt-1">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => handleCal(1)}
            disabled={!connected || calLoading !== null}
            className="min-h-[40px] sm:min-h-[44px] px-2 sm:px-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-xs sm:text-label-sm font-semibold text-light-on-surface dark:text-dark-on-surface disabled:opacity-50 transition-colors"
          >
            {calLoading === 'point1' ? 'Mencatat...' : 'Titik 1'}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => handleCal(2)}
            disabled={!connected || calLoading !== null}
            className="min-h-[40px] sm:min-h-[44px] px-2 sm:px-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-xs sm:text-label-sm font-semibold text-light-on-surface dark:text-dark-on-surface disabled:opacity-50 transition-colors"
          >
            {calLoading === 'point2' ? 'Mencatat...' : 'Titik 2'}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleCalReset}
            disabled={!connected || calLoading !== null}
            className="min-h-[40px] sm:min-h-[44px] px-2 sm:px-4 rounded bg-bad text-on-bad font-label text-xs sm:text-label-sm font-semibold disabled:opacity-50 transition-colors"
          >
            {calLoading === 'reset' ? 'Resetting...' : 'Reset'}
          </motion.button>
        </footer>
      </motion.article>

      {/* Kartu Akun & Logout (Tanpa kartu Perangkat IP/Jaringan) */}
      <motion.article
        variants={fadeUp}
        whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col justify-between gap-3 sm:gap-gutter-md"
      >
        <div className="flex items-center gap-2">
          <Icon name="manage_accounts" className="text-light-primary dark:text-dark-primary text-lg" />
          <h2 className="font-title text-sm sm:text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">Akun & Sesi</h2>
        </div>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Anda sedang masuk ke panel monitoring pakan ikan lele. Tekan tombol di bawah untuk keluar dari sesi akun ini.
        </p>
        <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] px-5 rounded border border-bad/40 dark:border-dark-error/40 font-label text-xs sm:text-label-lg font-semibold text-bad dark:text-dark-error bg-bad-soft/20 dark:bg-dark-error-container/20 hover:bg-bad-soft/50 dark:hover:bg-dark-error-container/40 transition-colors"
          >
            <Icon name="logout" className="text-base" />
            <span>Keluar (Log Out)</span>
          </motion.button>
        </div>
      </motion.article>
    </motion.div>
  )
}
