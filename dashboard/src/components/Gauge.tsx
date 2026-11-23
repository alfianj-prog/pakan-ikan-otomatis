import { motion } from 'framer-motion'

interface GaugeProps {
  value: number
  min: number
  max: number
  normalMin: number
  normalMax: number
  unit: string
  label: string
  statusLabel: string
  statusColor: string
}

function clamp(val: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, val))
}

function valueToAngle(val: number, min: number, max: number) {
  const ratio = clamp((val - min) / (max - min), 0, 1)
  return -90 + ratio * 180
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, startAngle)
  const end = polarToCartesian(cx, cy, r, endAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

export default function Gauge({
  value,
  min,
  max,
  normalMin,
  normalMax,
  unit,
  label,
  statusLabel,
  statusColor,
}: GaugeProps) {
  const cx = 100
  const cy = 90
  const r = 70

  const normalStartAngle = -90 + ((normalMin - min) / (max - min)) * 180
  const normalEndAngle = -90 + ((normalMax - min) / (max - min)) * 180
  const needleAngle = valueToAngle(value, min, max)

  const trackPath = describeArc(cx, cy, r, -90, 90)
  const normalPath = describeArc(cx, cy, r, normalStartAngle, normalEndAngle)

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 110" className="w-full max-w-[200px]">
        <path
          d={trackPath}
          fill="none"
          stroke="var(--border)"
          strokeWidth="10"
          strokeLinecap="round"
        />

        <path
          d={normalPath}
          fill="none"
          stroke="var(--ok-soft)"
          strokeWidth="10"
          strokeLinecap="round"
        />

        <motion.g
          initial={{ rotate: -90 }}
          animate={{ rotate: needleAngle }}
          transition={{ type: 'spring', stiffness: 80, damping: 15 }}
          style={{ originX: `${cx}px`, originY: `${cy}px` }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx + r - 14}
            y2={cy}
            stroke={statusColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r="4" fill={statusColor} />
        </motion.g>

        <text
          x={cx}
          y={cy - 8}
          textAnchor="middle"
          className="tabular-nums"
          fill="var(--text)"
          fontSize="22"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          {value.toFixed(1)}
        </text>

        <text
          x={cx}
          y={cy + 8}
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize="11"
          fontFamily="var(--font-sans)"
        >
          {unit}
        </text>
      </svg>

      <span className="mt-1 text-xs font-medium text-[var(--text-muted)]">{label}</span>
      <span
        className="mt-0.5 text-xs font-medium"
        style={{ color: statusColor }}
      >
        {statusLabel}
      </span>
    </div>
  )
}
