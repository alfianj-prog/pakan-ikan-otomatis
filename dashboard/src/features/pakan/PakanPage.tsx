import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Icon } from '../../components/Icon'
import { STAGE_MAP, STAGE_STEP, FEED_GRAM_MIN, FEED_GRAM_MAX } from '../../lib/constants'
import { doneAgoText } from '../../lib/format'
import { sendCommand, getSuccessToast } from '../../lib/commands'
import type { DeviceStatus } from '../../types/database'

const CHIPS = [50, 100, 200, 500]

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
}

export default function PakanPage() {
  const { status, connected } = useOutletContext<{ status: DeviceStatus; connected: boolean }>()
  const [gram, setGram] = useState(200)

  const stageLabel = STAGE_MAP[status.stage] ?? 'Siaga'
  const stageStep = STAGE_STEP[status.stage] ?? 0
  const lastFeed = status.done_ago >= 0 ? doneAgoText(status.done_ago, status.epoch) : '--:--:--'

  function adjustGram(delta: number) {
    setGram((v) => Math.max(FEED_GRAM_MIN, Math.min(FEED_GRAM_MAX, v + delta)))
  }

  function handleFeed() {
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: `Mengirim perintah pakan ${gram}g ke alat...`, type: 'info' } })
    )
    sendCommand({
      type: 'feed',
      payload: { g: gram },
      onSuccess: () => {
        const msg = getSuccessToast('feed', { g: gram })
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: msg, type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: `Gagal: ${err}`, type: 'bad' } }))
      },
    })
  }

  function handleTare() {
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Mengirim perintah tare (nol-kan timbangan)...', type: 'info' } })
    )
    sendCommand({
      type: 'tare',
      payload: {},
      onSuccess: () => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: getSuccessToast('tare', {}), type: 'ok' } }))
      },
      onError: (err) => {
        window.dispatchEvent(new CustomEvent('toast', { detail: { message: `Gagal: ${err}`, type: 'bad' } }))
      },
    })
  }

  const steps = ['Isi', 'Stabil', 'Salur', 'Selesai']

  const stats = [
    { label: 'Berat', value: `${status.weight} g`, primary: false },
    { label: 'Target', value: `${gram} g`, primary: false },
    { label: 'Tahap', value: stageLabel, primary: true },
    { label: 'Terakhir', value: lastFeed, mono: true },
  ]

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto flex flex-col gap-gutter-lg"
    >
      <motion.section variants={fadeUp} aria-label="Status pakan" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        {stats.map((s, i) => (
          <motion.article
            key={s.label}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: i * 0.08, duration: 0.4, ease: 'easeOut' as const }}
            whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className="h-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-sm"
          >
            <h2 className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{s.label}</h2>
            <p className={`tabular-nums ${
              s.primary
                ? 'font-headline text-headline-lg text-light-primary dark:text-dark-primary'
                : s.mono
                  ? 'font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface'
                  : 'font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface'
            }`}>
              {s.value}
            </p>
          </motion.article>
        ))}
      </motion.section>

      <motion.section variants={fadeUp} aria-label="Tahapan pakan" className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg">
        <div className="grid grid-cols-4 gap-gutter-sm items-center">
          {steps.map((label, i) => {
            const active = stageStep >= i + 1
            return (
              <motion.div
                key={label}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.35, type: 'spring', stiffness: 300, damping: 20 }}
                className="flex flex-col items-center gap-gutter-xs"
              >
                <motion.div
                  animate={active && stageStep === i + 1 ? { scale: [1, 1.12, 1] } : {}}
                  transition={active && stageStep === i + 1 ? { repeat: Infinity, duration: 2, ease: 'easeInOut' } : {}}
                  className={`w-10 h-10 rounded-full border flex items-center justify-center font-mono text-mono-sm transition-colors duration-state-change ${
                    active
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {active && stageStep > i + 1 ? (
                    <Icon name="check" className="text-[18px]" />
                  ) : (
                    i + 1
                  )}
                </motion.div>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {label}
                </span>
              </motion.div>
            )
          })}
        </div>
      </motion.section>

      <motion.section variants={fadeUp} aria-label="Kontrol pakan" className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => adjustGram(-25)}
              aria-label="Kurangi gram"
              className="w-[44px] h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
            >
              <Icon name="remove" />
            </motion.button>
            <input
              type="number"
              min={FEED_GRAM_MIN}
              max={FEED_GRAM_MAX}
              value={gram}
              onChange={(e) => setGram(Math.max(FEED_GRAM_MIN, Math.min(FEED_GRAM_MAX, Number(e.target.value) || 0)))}
              aria-label="Jumlah gram pakan"
              className="w-32 min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md font-mono text-mono-lg text-center text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary dark:focus:border-dark-primary focus:ring-0 focus:outline-none transition-colors duration-state-change"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => adjustGram(25)}
              aria-label="Tambah gram"
              className="w-[44px] h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
            >
              <Icon name="add" />
            </motion.button>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {CHIPS.map((g) => (
              <motion.button
                key={g}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => setGram(g)}
                className={`min-h-[44px] px-gutter-md rounded border font-mono text-mono-sm transition-all duration-state-change ${
                  gram === g
                    ? 'border-light-primary dark:border-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                {g} g
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleFeed}
            disabled={!connected || status.feed_busy}
            className="flex-1 inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-all duration-state-change disabled:opacity-50 disabled:pointer-events-none"
          >
            <Icon name="play_arrow" className="text-[18px]" />
            <span>Mulai</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleTare}
            disabled={!connected || status.feed_busy}
            className="sm:w-40 inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg transition-all duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high disabled:opacity-50 disabled:pointer-events-none"
          >
            <span>Tare</span>
          </motion.button>
        </div>
      </motion.section>
    </motion.div>
  )
}
