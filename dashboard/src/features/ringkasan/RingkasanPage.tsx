import { useState } from 'react'
import { useOutletContext, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { StatusBadge } from '../../components/Badge'
import { Icon } from '../../components/Icon'
import { STAGE_MAP } from '../../lib/constants'
import { doneAgoText, formatTimeWIB } from '../../lib/format'
import { sendCommand, getSuccessToast } from '../../lib/commands'
import type { DeviceStatus } from '../../types/database'

function statusVariant(state: number): 'ok' | 'warn' | 'bad' {
  if (state === 0) return 'ok'
  return 'bad'
}

function computeNeedleRotation(value: number, min: number, max: number): number {
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)))
  return -90 + ratio * 180
}

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: i * 0.06, duration: 0.4, ease: 'easeOut' as const },
  }),
}

const hoverLift = {
  whileHover: { y: -2, boxShadow: '0 6px 20px -4px rgba(0,0,0,0.1)' },
  transition: { type: 'spring' as const, stiffness: 400, damping: 25 },
}

function AnimatedSparkline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 18" className={`w-14 h-3.5 sm:w-16 sm:h-4 ${className ?? ''}`} aria-hidden="true">
      <motion.polyline
        fill="none"
        className="stroke-light-primary dark:stroke-dark-primary"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, delay: 0.4, ease: 'easeOut' as const }}
        points="2,12 12,10 22,11 32,8 42,9 52,7 62,8"
      />
    </svg>
  )
}

function GaugeCard({
  title,
  value,
  unit,
  min,
  max,
  rangeMin,
  rangeMax,
  state,
  labels,
  index,
}: {
  title: string
  value: number
  unit: string
  min: number
  max: number
  rangeMin: number
  rangeMax: number
  state: number
  labels: [string, string, string]
  index: number
}) {
  const rotation = computeNeedleRotation(value, min, max)
  const normalStart = ((rangeMin - min) / (max - min)) * 180
  const normalSweep = ((rangeMax - rangeMin) / (max - min)) * 180
  const valueAngle = ((value - min) / (max - min)) * 180

  const normalStartRad = (Math.PI * (180 + normalStart)) / 180
  const normalEndRad = (Math.PI * (180 + normalStart + normalSweep)) / 180
  const valueEndRad = (Math.PI * (180 + valueAngle)) / 180

  const cx = 130
  const cy = 128
  const r = 96

  const normalArcPath = `M ${cx + r * Math.cos(normalStartRad)} ${cy + r * Math.sin(normalStartRad)} A ${r} ${r} 0 ${normalSweep > 180 ? 1 : 0} 1 ${cx + r * Math.cos(normalEndRad)} ${cy + r * Math.sin(normalEndRad)}`
  const valueArcPath = `M ${cx + r * Math.cos(Math.PI)} ${cy + r * Math.sin(Math.PI)} A ${r} ${r} 0 ${valueAngle > 180 ? 1 : 0} 1 ${cx + r * Math.cos(valueEndRad)} ${cy + r * Math.sin(valueEndRad)}`

  return (
    <motion.article
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      {...hoverLift}
      className="h-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 sm:p-gutter-lg flex flex-col justify-between gap-2.5 sm:gap-gutter-md cursor-default"
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <motion.span
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
            className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary"
          />
          <h2 className="font-title text-sm sm:text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">
            {title}
          </h2>
        </div>
        <StatusBadge
          label={state === 0 ? 'Normal' : 'Bahaya'}
          variant={statusVariant(state)}
        />
      </header>

      <div className="flex flex-col items-center justify-center py-1">
        <svg viewBox="0 0 260 150" className="w-full max-w-[240px] sm:max-w-[280px] overflow-visible" role="img" aria-label={`Gauge ${title}`}>
          <path d="M 22 128 A 108 108 0 0 1 238 128" fill="none" className="stroke-light-outline-variant dark:stroke-dark-outline-variant" strokeWidth="2" strokeDasharray="2 10" />
          <motion.path
            d="M 34 128 A 96 96 0 0 1 226 128"
            fill="none"
            className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high"
            strokeWidth="14"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: index * 0.1, ease: 'easeOut' as const }}
          />
          <motion.path
            d={normalArcPath}
            fill="none"
            className="stroke-ok"
            strokeWidth="14"
            strokeLinecap="butt"
            opacity="0.9"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.2 + index * 0.1, ease: 'easeOut' as const }}
          />
          <motion.path
            d={valueArcPath}
            fill="none"
            className="stroke-light-primary dark:stroke-dark-primary"
            strokeWidth="4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: 0.3 + index * 0.1, ease: 'easeOut' as const }}
          />
          <text x="26" y="146" className="fill-light-outline dark:fill-dark-outline font-mono text-[10px]" textAnchor="middle">{labels[0]}</text>
          <text x="130" y="18" className="fill-light-outline dark:fill-dark-outline font-mono text-[10px]" textAnchor="middle">{labels[1]}</text>
          <text x="234" y="146" className="fill-light-outline dark:fill-dark-outline font-mono text-[10px]" textAnchor="middle">{labels[2]}</text>
          <motion.g
            initial={{ rotate: -90 }}
            animate={{ rotate: rotation }}
            transition={{ type: 'spring', stiffness: 50, damping: 12, delay: 0.4 + index * 0.1 }}
            style={{ transformOrigin: '130px 128px' }}
          >
            <line x1="130" y1="128" x2="130" y2="44" className="stroke-light-on-surface dark:stroke-dark-on-surface" strokeWidth="3" strokeLinecap="round" />
            <circle cx="130" cy="128" r="8" className="fill-light-surface-container-lowest dark:fill-dark-surface-container-high stroke-light-primary dark:stroke-dark-primary" strokeWidth="3" />
          </motion.g>
        </svg>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 + index * 0.1, duration: 0.3 }}
          className="flex flex-col items-center gap-0.5 mt-1"
        >
          <span className="font-headline text-2xl sm:text-display-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {value.toFixed(unit === '°C' ? 1 : 2)}{unit ? ` ${unit}` : ''}
          </span>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs sm:text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Aman: {rangeMin} – {rangeMax}{unit ? ` ${unit}` : ''}
            </span>
            <AnimatedSparkline />
          </div>
        </motion.div>
      </div>
    </motion.article>
  )
}

export default function RingkasanPage() {
  const { status, connected } = useOutletContext<{ status: DeviceStatus; connected: boolean }>()
  const [isMuting, setIsMuting] = useState(false)

  const stageLabel = STAGE_MAP[status.stage] ?? 'Siaga'
  const lastFeed = status.done_ago >= 0 ? doneAgoText(status.done_ago, status.epoch) : formatTimeWIB(0)
  // Sesuai ESP32: valve=1 = terbuka, valve=0 = tertutup
  const isValveOpen = status.valve === 1
  const valveLabel = isValveOpen ? 'Terbuka' : 'Tertutup'
  const sysOk = status.sys_level <= 1
  const hasIncident = status.incident || status.sys_level === 3

  function handleMuteAlarm() {
    setIsMuting(true)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Membisukan alarm buzzer...', type: 'info' } })
    )
    sendCommand({
      type: 'mute',
      payload: {},
      onSuccess: () => {
        setIsMuting(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('mute', {}), type: 'ok' } })
        )
      },
      onError: (err) => {
        setIsMuting(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal membisukan: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  const statusCards = [
    {
      to: '/pakan',
      label: 'Pakan',
      icon: 'set_meal',
      value: stageLabel,
      sub: lastFeed,
      isLink: true,
    },
    {
      label: 'Berat Pakan',
      icon: 'scale',
      value: `${status.weight} g`,
      progress: Math.min(100, (status.weight / Math.max(1, status.feed_target || 200)) * 100),
    },
    {
      to: '/valve',
      label: 'Valve Air',
      icon: 'valve',
      value: valveLabel,
      sub:
        status.uptime > 0 && status.uptime <= 60
          ? `Boot Guard (${Math.max(1, 60 - status.uptime)}s)`
          : isValveOpen
            ? `Terbuka ${status.valve_s} dtk`
            : 'Tertutup rapat',
      isLink: true,
    },
    {
      label: 'Status Sistem',
      icon: 'check_circle',
      value: sysOk ? 'Normal' : status.sys_text || 'Peringatan',
      sysOk,
    },
  ]

  return (
    <div className="max-w-[1280px] mx-auto flex flex-col gap-3.5 sm:gap-gutter-lg">
      {/* Banner Alarm & Tombol Bisukan Cepat */}
      {hasIncident && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg p-3 sm:p-4 bg-bad-soft/40 dark:bg-dark-error-container/30 border border-bad/40 dark:border-dark-error/40 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="notifications_active" className="text-bad dark:text-dark-error text-xl animate-bounce" />
            <div className="flex flex-col">
              <span className="font-semibold text-xs sm:text-sm text-bad dark:text-dark-error">
                {status.sys_text || 'Alarm Sistem Aktif'}
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Kondisi parameter kolam di luar ambang batas aman.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleMuteAlarm}
            disabled={!connected || isMuting}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-bad text-on-bad text-xs font-semibold hover:bg-bad/90 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all shadow-sm"
          >
            <Icon name={isMuting ? 'hourglass_top' : 'volume_off'} className={`text-sm ${isMuting ? 'animate-spin' : ''}`} />
            <span>{isMuting ? 'Membisukan...' : 'Bisukan Alarm'}</span>
          </button>
        </motion.div>
      )}

      {/* Sensor Air Gauges */}
      <section aria-label="Sensor air" className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-gutter-lg items-stretch">
        <GaugeCard
          title="pH Air"
          value={status.ph}
          unit=""
          min={0}
          max={14}
          rangeMin={status.ph_min}
          rangeMax={status.ph_max}
          state={status.ph_state}
          labels={['0', '7', '14']}
          index={0}
        />
        <GaugeCard
          title="Suhu Air"
          value={status.temp}
          unit="°C"
          min={10}
          max={40}
          rangeMin={status.t_min}
          rangeMax={status.t_max}
          state={status.temp_state}
          labels={['10°', '25°', '40°']}
          index={1}
        />
      </section>

      {/* Ringkasan Status 4 Kartu */}
      <section aria-label="Status ringkas" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-gutter-md items-stretch">
        {statusCards.map((card, i) => {
          const inner = (
            <>
              <header className="flex items-center justify-between gap-1">
                <h3 className="font-label text-xs sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate font-medium">
                  {card.label}
                </h3>
                <Icon
                  name={card.icon}
                  className={`text-[17px] sm:text-[18px] shrink-0 ${card.sysOk === false ? 'text-bad' : card.sysOk === true ? 'text-ok' : 'text-light-primary dark:text-dark-primary'}`}
                />
              </header>
              <div className="flex flex-col gap-1">
                <p className={`font-headline text-base sm:text-headline-md font-bold tabular-nums truncate ${
                  card.sysOk === false
                    ? 'text-bad dark:text-dark-error'
                    : card.sysOk === true
                      ? 'text-ok dark:text-ok-soft'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                }`}>
                  {card.value}
                </p>
                {card.sub && (
                  <p className="font-mono text-[11px] sm:text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                    {card.sub}
                  </p>
                )}
                {card.progress !== undefined && (
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden mt-0.5">
                    <motion.div
                      className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${card.progress}%` }}
                      transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' as const }}
                    />
                  </div>
                )}
              </div>
            </>
          )

          const cls = "h-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 sm:p-gutter-lg flex flex-col justify-between gap-2 sm:gap-gutter-md transition-all hover:border-light-primary dark:hover:border-dark-primary shadow-xs"

          return (
            <motion.div
              key={card.label}
              custom={i + 2}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
              className="h-full"
            >
              {card.isLink && card.to ? (
                <Link to={card.to} className={cls}>{inner}</Link>
              ) : (
                <article className={cls}>{inner}</article>
              )}
            </motion.div>
          )
        })}
      </section>
    </div>
  )
}
