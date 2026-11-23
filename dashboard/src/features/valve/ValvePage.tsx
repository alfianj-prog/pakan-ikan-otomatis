import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { sendCommand, getSuccessToast } from '../../lib/commands'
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

  const isOpen = status.valve === 1
  const valveLabel = isOpen ? 'Terbuka' : 'Tertutup'
  const maxS = status.valve_max_s || 2400
  const pct = isOpen ? Math.min(100, (status.valve_s / maxS) * 100) : 0

  function handleClose() {
    sendCommand({
      type: 'valve_off',
      payload: {},
      onSuccess: () => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('valve_off', {}), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: err, type: 'bad' } }))
      },
    })
  }

  function handleMute() {
    sendCommand({
      type: 'mute',
      payload: {},
      onSuccess: () => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('mute', {}), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: err, type: 'bad' } }))
      },
    })
  }

  const leverRotation = isOpen ? 90 : 0

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto flex flex-col gap-gutter-lg"
    >
      <motion.article
        variants={fadeUp}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-xl flex flex-col items-center justify-center gap-gutter-lg"
      >
        <motion.svg
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.2 }}
          viewBox="0 0 180 120"
          className="w-44 h-28"
          role="img"
          aria-label="Status ball valve"
        >
          <rect x="10" y="48" width="160" height="24" rx="4" className="fill-light-surface-container-high dark:fill-dark-surface-container-high stroke-light-outline-variant dark:stroke-dark-outline-variant" strokeWidth="2" />
          <motion.circle
            cx="90"
            cy="60"
            r="24"
            className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-primary dark:stroke-dark-primary"
            strokeWidth="3"
            animate={isOpen ? { stroke: ['var(--color-light-primary)', 'var(--color-ok)', 'var(--color-light-primary)'] } : {}}
            transition={isOpen ? { repeat: Infinity, duration: 2.5 } : {}}
          />
          <motion.g
            animate={{ rotate: leverRotation }}
            transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            style={{ transformOrigin: '90px 60px' }}
          >
            <rect x="86" y="16" width="8" height="44" rx="4" className="fill-light-on-surface dark:fill-dark-on-surface" />
          </motion.g>
          <circle cx="90" cy="60" r="6" className="fill-light-primary dark:fill-dark-primary" />
          {isOpen && (
            <>
              <motion.rect
                x="118" y="56" width="20" height="8" rx="4"
                className="fill-light-primary/40 dark:fill-dark-primary/40"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: [0, 0.6, 0], x: [0, 15, 30] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeOut' as const }}
              />
              <motion.rect
                x="118" y="56" width="14" height="6" rx="3"
                className="fill-light-primary/30 dark:fill-dark-primary/30"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: [0, 0.5, 0], x: [0, 12, 25] }}
                transition={{ repeat: Infinity, duration: 1.8, delay: 0.4, ease: 'easeOut' as const }}
              />
            </>
          )}
        </motion.svg>

        <div className="flex flex-col items-center gap-gutter-xs">
          <motion.span
            key={valveLabel}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="font-headline text-display-lg-mobile sm:text-display-lg text-light-on-surface dark:text-dark-on-surface"
          >
            {valveLabel}
          </motion.span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {status.incident ? 'Insiden' : 'Normal'}
          </span>
        </div>
      </motion.article>

      <motion.section
        variants={fadeUp}
        aria-label="Progres valve"
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Durasi terbuka</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {status.valve_s} / {maxS} dtk
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' as const }}
          />
        </div>
      </motion.section>

      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-gutter-md">
        <motion.button
          whileHover={connected && isOpen ? { scale: 1.02 } : {}}
          whileTap={connected && isOpen ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleClose}
          disabled={!connected || !isOpen}
          className="flex-1 inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-bad text-on-bad font-label text-label-lg disabled:bg-light-surface-container-high dark:disabled:bg-dark-surface-container-high disabled:text-light-on-surface-variant dark:disabled:text-dark-on-surface-variant disabled:pointer-events-none transition-colors duration-state-change"
        >
          <span>Tutup Sekarang</span>
        </motion.button>
        <motion.button
          whileHover={connected && isOpen ? { scale: 1.02 } : {}}
          whileTap={connected && isOpen ? { scale: 0.97 } : {}}
          type="button"
          onClick={handleMute}
          disabled={!connected || !isOpen}
          className="flex-1 inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg disabled:bg-light-surface-container-high dark:disabled:bg-dark-surface-container-high disabled:text-light-on-surface-variant dark:disabled:text-dark-on-surface-variant disabled:pointer-events-none transition-colors duration-state-change"
        >
          <span>Bisukan</span>
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
