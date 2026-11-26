import { WIB_OFFSET_H } from './constants'

export function epochToWIB(epoch: number): Date {
  const utcMs = epoch * 1000
  const wibMs = utcMs + WIB_OFFSET_H * 3600_000
  return new Date(wibMs)
}

export function formatTimeWIB(epoch: number): string {
  if (!epoch) return '--:--:--'
  const d = epochToWIB(epoch)
  const h = String(d.getUTCHours()).padStart(2, '0')
  const m = String(d.getUTCMinutes()).padStart(2, '0')
  const s = String(d.getUTCSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

export function formatLogTime(epoch: number): string {
  if (!epoch) return '—'
  const d = epochToWIB(epoch)
  const dd = String(d.getUTCDate()).padStart(2, '0')
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const h = String(d.getUTCHours()).padStart(2, '0')
  const mi = String(d.getUTCMinutes()).padStart(2, '0')
  const s = String(d.getUTCSeconds()).padStart(2, '0')
  return `${dd}/${mm} ${h}:${mi}:${s}`
}

export function formatDuration(seconds: number): string {
  if (seconds < 0) return '—'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatCountdown(seconds: number): string {
  if (seconds <= 0) return '00:00:00'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function doneAgoText(doneAgo: number, epoch: number): string {
  if (doneAgo < 0) return '—'
  const nowSec = Math.floor(Date.now() / 1000)
  const refEpoch = (epoch && Math.abs(nowSec - epoch) < 86400) ? epoch : nowSec
  const feedEpoch = refEpoch - doneAgo
  return formatTimeWIB(feedEpoch)
}
