import { VALIDATION, FEED_GRAM_MIN, FEED_GRAM_MAX, SCHEDULE_GAP_MIN } from './constants'

export function validateRange(key: keyof typeof VALIDATION, value: number): string | null {
  const range = VALIDATION[key]
  if (value < range.min || value > range.max) {
    return `Harus antara ${range.min} dan ${range.max}`
  }
  return null
}

export function validateGram(value: number): string | null {
  if (value < FEED_GRAM_MIN || value > FEED_GRAM_MAX) {
    return `Harus antara ${FEED_GRAM_MIN} dan ${FEED_GRAM_MAX}`
  }
  return null
}

export function validatePhMinMax(phMin: number, phMax: number): string | null {
  if (phMin >= phMax) return 'pH Min harus < pH Max'
  return null
}

export function validateTempMinMax(tMin: number, tMax: number): string | null {
  if (tMin >= tMax) return 'Suhu Min harus < Suhu Max'
  return null
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

export function validateScheduleGap(
  t1: string,
  e1: boolean,
  t2: string,
  e2: boolean,
): string | null {
  if (!e1 || !e2) return null
  const m1 = timeToMinutes(t1)
  const m2 = timeToMinutes(t2)
  const diff = Math.abs(m1 - m2)
  const circularDiff = Math.min(diff, 1440 - diff)
  if (circularDiff < SCHEDULE_GAP_MIN) {
    return `Jarak minimal ${SCHEDULE_GAP_MIN} menit`
  }
  return null
}
