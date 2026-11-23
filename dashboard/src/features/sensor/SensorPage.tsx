import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { StatusBadge } from '../../components/Badge'
import { useHistory } from '../../hooks/useHistory'
import type { DeviceStatus } from '../../types/database'

function statusVariant(state: number): 'ok' | 'warn' | 'bad' {
  if (state === 0) return 'ok'
  return 'bad'
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
}

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } },
}

function ChartPanel({
  title,
  currentValue,
  unit,
  rangeMin,
  rangeMax,
  state,
  data,
  dataKey,
  index,
}: {
  title: string
  currentValue: number
  unit: string
  rangeMin: number
  rangeMax: number
  state: number
  data: { t: number | null; p: number | null }[]
  dataKey: 't' | 'p'
  index: number
}) {
  const chartW = 800
  const chartH = 200
  const padL = 44
  const padR = 10
  const padT = 20
  const padB = 30
  const drawW = chartW - padL - padR
  const drawH = chartH - padT - padB

  const yRange = rangeMax - rangeMin + (rangeMax - rangeMin) * 0.6
  const yMin = rangeMin - (rangeMax - rangeMin) * 0.3

  const normalY1 = padT + drawH * (1 - (rangeMax - yMin) / yRange)
  const normalY2 = padT + drawH * (1 - (rangeMin - yMin) / yRange)
  const normalH = normalY2 - normalY1

  const values = data.map((d) => d[dataKey]).filter((v): v is number => v !== null)
  const points = values
    .map((v, i) => {
      const x = padL + (i / Math.max(1, values.length - 1)) * drawW
      const y = padT + drawH * (1 - (v - yMin) / yRange)
      return `${x},${y}`
    })
    .join(' L ')

  const mid = (rangeMin + rangeMax) / 2

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.15, duration: 0.45, ease: 'easeOut' as const }}
      whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
      className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md cursor-default"
    >
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-baseline gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">{title}</h2>
          <motion.span
            key={currentValue}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums"
          >
            {currentValue.toFixed(dataKey === 't' ? 1 : 2)} {unit}
          </motion.span>
        </div>
        <div className="flex items-center gap-gutter-md">
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="w-3 h-2 rounded-sm bg-ok/25 border border-ok/60" />
            {rangeMin} – {rangeMax} {unit}
          </span>
          <StatusBadge label={state === 0 ? 'Normal' : 'Bahaya'} variant={statusVariant(state)} />
        </div>
      </header>

      <div className="relative w-full h-[220px]">
        <svg viewBox={`0 0 ${chartW} ${chartH}`} preserveAspectRatio="none" className="w-full h-full overflow-visible" role="img" aria-label={`Grafik tren ${title} 12 jam`}>
          <motion.rect
            x={padL} y={normalY1} width={drawW} height={Math.max(0, normalH)}
            className="fill-ok"
            opacity="0.10"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.2 + index * 0.1 }}
            style={{ transformOrigin: `${padL}px ${normalY1}px` }}
          />
          <line x1={padL} y1={normalY1} x2={padL + drawW} y2={normalY1} className="stroke-ok" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
          <line x1={padL} y1={normalY2} x2={padL + drawW} y2={normalY2} className="stroke-ok" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
          <text x={padL - 8} y={normalY1 + 4} textAnchor="end" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">{rangeMax}{unit === '°C' ? '°' : ''}</text>
          <text x={padL - 8} y={padT + drawH * (1 - (mid - yMin) / yRange) + 4} textAnchor="end" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">{mid.toFixed(dataKey === 'p' ? 1 : 0)}{unit === '°C' ? '°' : ''}</text>
          <text x={padL - 8} y={normalY2 + 4} textAnchor="end" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">{rangeMin}{unit === '°C' ? '°' : ''}</text>
          {points && (
            <motion.path
              d={`M ${points}`}
              fill="none"
              className="stroke-light-primary dark:stroke-dark-primary"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.2, delay: 0.3 + index * 0.15, ease: 'easeOut' as const }}
            />
          )}
          <text x={padL} y={chartH - 5} textAnchor="start" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">00:00</text>
          <text x={padL + drawW * 0.33} y={chartH - 5} textAnchor="middle" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">04:00</text>
          <text x={padL + drawW * 0.66} y={chartH - 5} textAnchor="middle" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">08:00</text>
          <text x={padL + drawW} y={chartH - 5} textAnchor="end" className="fill-light-outline dark:fill-dark-outline font-mono text-[11px]">12:00</text>
        </svg>
      </div>
    </motion.article>
  )
}

export default function SensorPage() {
  const { status } = useOutletContext<{ status: DeviceStatus }>()
  const history = useHistory()

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="max-w-[1280px] mx-auto flex flex-col gap-gutter-lg"
    >
      <motion.div variants={fadeUp}>
        <ChartPanel
          title="Suhu"
          currentValue={status.temp}
          unit="°C"
          rangeMin={status.t_min}
          rangeMax={status.t_max}
          state={status.temp_state}
          data={history}
          dataKey="t"
          index={0}
        />
      </motion.div>
      <motion.div variants={fadeUp}>
        <ChartPanel
          title="pH"
          currentValue={status.ph}
          unit=""
          rangeMin={status.ph_min}
          rangeMax={status.ph_max}
          state={status.ph_state}
          data={history}
          dataKey="p"
          index={1}
        />
      </motion.div>
    </motion.div>
  )
}
