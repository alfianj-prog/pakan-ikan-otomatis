import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { sendCommand, getSuccessToast } from '../../lib/commands'
import { Icon } from '../../components/Icon'
import type { DeviceStatus } from '../../types/database'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
}

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
}

export default function ValvePage() {
  const { status, connected } = useOutletContext<{ status: DeviceStatus; connected: boolean }>()
  const [loadingAction, setLoadingAction] = useState<string | null>(null)

  // Kompensasi logika relay terbalik di hardware:
  // Relay modul active-HIGH, tapi kode ESP32 pakai active-LOW (open-drain).
  // Fisiknya: valve=1 (ESP32 bilang ON) → relay ternyata TERTUTUP secara fisik
  //           valve=0 (ESP32 bilang OFF) → relay ternyata TERBUKA secara fisik
  // Jadi di web kita BALIK tampilannya:
  const isOpen = status.valve === 0
  const valveLabel = isOpen ? 'Terbuka' : 'Tertutup'
  const maxS = status.valve_max_s || 2400
  const pct = isOpen ? Math.min(100, (status.valve_s / maxS) * 100) : 0

  function handleOpen() {
    setLoadingAction('open')
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Mengirim perintah buka valve...', type: 'info' } })
    )

    // Kirim valve_off ke ESP32 karena logika relay terbalik:
    // valve_off → setRelay(false) → HIGH → relay mati → valve fisik TERBUKA
    sendCommand({
      type: 'valve_off',
      payload: {},
      onSuccess: () => {
        setLoadingAction(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: 'Perintah buka valve berhasil dikirim', type: 'ok' } })
        )
      },
      onError: (err) => {
        setLoadingAction(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  function handleClose() {
    setLoadingAction('close')
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Mengirim perintah tutup valve...', type: 'info' } })
    )

    // Kirim valve_on ke ESP32 karena logika relay terbalik:
    // valve_on → setRelay(true) → LOW → relay aktif → valve fisik TERTUTUP
    sendCommand({
      type: 'valve_on',
      payload: {},
      onSuccess: () => {
        setLoadingAction(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: 'Perintah tutup valve berhasil dikirim', type: 'ok' } })
        )
      },
      onError: (err) => {
        setLoadingAction(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  function handleMute() {
    setLoadingAction('mute')
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Membisukan alarm buzzer...', type: 'info' } })
    )

    sendCommand({
      type: 'mute',
      payload: {},
      onSuccess: () => {
        setLoadingAction(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('mute', {}), type: 'ok' } })
        )
      },
      onError: (err) => {
        setLoadingAction(null)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  const leverRotation = isOpen ? 90 : 0

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto flex flex-col gap-3.5 sm:gap-gutter-lg"
    >
      {/* Banner Penjaga Booting (Boot Guard 60 Detik Awal) */}
      {status.uptime > 0 && status.uptime <= 60 && (
        <motion.div
          variants={fadeUp}
          className="rounded-lg p-3 sm:p-3.5 bg-light-primary/10 dark:bg-dark-primary/10 border border-light-primary/30 dark:border-dark-primary/30 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="shield" className="text-light-primary dark:text-dark-primary text-xl" />
            <div className="flex flex-col">
              <span className="font-semibold text-xs sm:text-sm text-light-primary dark:text-dark-primary">
                Penjaga Boot Aktif ({Math.max(1, 60 - status.uptime)} dtk tersisa)
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Alat baru menyala. Valve otomatis dinonaktifkan sementara selama masa stabilisasi sensor.
              </span>
            </div>
          </div>
          <span className="shrink-0 px-2.5 py-1 rounded bg-light-primary/20 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary text-xs font-mono font-bold">
            BOOT
          </span>
        </motion.div>
      )}

      {/* Banner Insiden Jika Ada */}
      {status.incident && (
        <motion.div
          variants={fadeUp}
          className="rounded-lg p-3.5 sm:p-4 bg-bad-soft/40 dark:bg-dark-error-container/30 border border-bad/40 dark:border-dark-error/40 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="warning" className="text-bad dark:text-dark-error text-xl animate-bounce" />
            <div className="flex flex-col">
              <span className="font-semibold text-xs sm:text-sm text-bad dark:text-dark-error">
                Peringatan: Insiden Kualitas Air Terdeteksi!
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {status.sys_text || 'Solenoid valve merespon kondisi air di luar ambang batas.'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleMute}
            disabled={!connected || loadingAction === 'mute'}
            className="shrink-0 px-3 py-1.5 rounded bg-bad text-on-bad text-xs font-semibold hover:bg-bad/90 transition-colors"
          >
            Bisukan
          </button>
        </motion.div>
      )}

      {/* Visualisasi Katup Valve */}
      <motion.article
        variants={fadeUp}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 sm:p-gutter-xl flex flex-col items-center justify-center gap-4 sm:gap-gutter-lg"
      >
        <motion.svg
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.15 }}
          viewBox="0 0 180 120"
          className="w-36 h-24 sm:w-44 sm:h-28"
          role="img"
          aria-label="Status ball valve"
        >
          {/* Pipa horizontal */}
          <rect
            x="10"
            y="48"
            width="160"
            height="24"
            rx="4"
            className="fill-light-surface-container-high dark:fill-dark-surface-container-high stroke-light-outline-variant dark:stroke-dark-outline-variant"
            strokeWidth="2"
          />

          {/* Badan katup lingkaran */}
          <motion.circle
            cx="90"
            cy="60"
            r="24"
            className={`fill-light-surface-container-low dark:fill-dark-surface-container transition-colors duration-300 ${
              isOpen ? 'stroke-ok' : 'stroke-light-outline-variant dark:stroke-dark-outline-variant'
            }`}
            strokeWidth="3"
            animate={isOpen ? { stroke: ['#15803D', '#22C55E', '#15803D'] } : {}}
            transition={isOpen ? { repeat: Infinity, duration: 2.2 } : {}}
          />

          {/* Tuas Valve */}
          <motion.g
            animate={{ rotate: leverRotation }}
            transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            style={{ transformOrigin: '90px 60px' }}
          >
            <rect
              x="86"
              y="16"
              width="8"
              height="44"
              rx="4"
              className={isOpen ? 'fill-ok' : 'fill-light-outline dark:fill-dark-outline'}
            />
          </motion.g>

          <circle
            cx="90"
            cy="60"
            r="6"
            className={isOpen ? 'fill-ok' : 'fill-light-outline dark:fill-dark-outline'}
          />

          {/* Efek aliran air saat terbuka */}
          {isOpen && (
            <>
              <motion.rect
                x="118"
                y="56"
                width="20"
                height="8"
                rx="4"
                className="fill-light-primary/60 dark:fill-dark-primary/60"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: [0, 0.7, 0], x: [0, 15, 30] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeOut' as const }}
              />
              <motion.rect
                x="118"
                y="56"
                width="14"
                height="6"
                rx="3"
                className="fill-light-primary/40 dark:fill-dark-primary/40"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: [0, 0.6, 0], x: [0, 12, 25] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: 0.3, ease: 'easeOut' as const }}
              />
            </>
          )}
        </motion.svg>

        <div className="flex flex-col items-center gap-1">
          <motion.span
            key={valveLabel}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`font-headline text-2xl sm:text-display-lg font-bold tracking-tight ${
              isOpen ? 'text-ok dark:text-emerald-400' : 'text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            {valveLabel}
          </motion.span>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isOpen ? 'bg-ok animate-pulse' : 'bg-light-outline dark:bg-dark-outline'
              }`}
            />
            <span className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isOpen ? 'Katup terbuka mengalirkan air' : 'Katup tertutup rapat'}
            </span>
          </div>
        </div>
      </motion.article>

      {/* Progress Durasi Terbuka */}
      <motion.section
        variants={fadeUp}
        aria-label="Progres valve"
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-gutter-lg flex flex-col gap-2.5 sm:gap-gutter-md"
      >
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="font-label font-medium text-light-on-surface dark:text-dark-on-surface">Durasi Katup Terbuka</span>
          <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums font-semibold">
            {status.valve_s} / {maxS} dtk
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
          <motion.div
            className={`h-full rounded-full transition-colors ${
              pct > 80 ? 'bg-bad' : 'bg-light-primary dark:bg-dark-primary'
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' as const }}
          />
        </div>
      </motion.section>

      {/* Tombol Kontrol Manual: Buka, Tutup, Bisukan Alarm (Selalu Bisa Ditekan) */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-gutter-md">
        {/* Tombol Buka Manual */}
        <motion.button
          whileHover={connected && loadingAction === null ? { scale: 1.02 } : {}}
          whileTap={connected && loadingAction === null ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleOpen}
          disabled={!connected || loadingAction !== null}
          className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded font-label text-xs sm:text-label-lg font-semibold transition-all shadow-sm ${
            isOpen
              ? 'border-2 border-ok bg-ok/15 text-ok dark:text-emerald-400 hover:bg-ok/25'
              : 'bg-ok text-on-ok hover:bg-ok/90'
          } disabled:opacity-50 disabled:pointer-events-none`}
        >
          <Icon name="water_drop" className="text-base" />
          <span>{loadingAction === 'open' ? 'Membuka...' : isOpen ? 'Buka Valve (Aktif)' : 'Buka Valve Manual'}</span>
        </motion.button>

        {/* Tombol Tutup Manual */}
        <motion.button
          whileHover={connected && loadingAction === null ? { scale: 1.02 } : {}}
          whileTap={connected && loadingAction === null ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleClose}
          disabled={!connected || loadingAction !== null}
          className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded font-label text-xs sm:text-label-lg font-semibold transition-all shadow-sm ${
            isOpen
              ? 'bg-bad text-on-bad hover:bg-bad/90 shadow-md ring-2 ring-bad/50'
              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
          } disabled:opacity-50 disabled:pointer-events-none`}
        >
          <Icon name="block" className="text-base" />
          <span>{loadingAction === 'close' ? 'Menutup...' : isOpen ? 'Tutup Valve Sekarang' : 'Tutup Valve Manual'}</span>
        </motion.button>

        {/* Tombol Bisukan Alarm */}
        <motion.button
          whileHover={connected && loadingAction === null ? { scale: 1.02 } : {}}
          whileTap={connected && loadingAction === null ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleMute}
          disabled={!connected || loadingAction !== null}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-xs sm:text-label-lg font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-50 disabled:pointer-events-none transition-all"
        >
          <Icon name="volume_off" className="text-base" />
          <span>{loadingAction === 'mute' ? 'Membisukan...' : 'Bisukan Alarm'}</span>
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
