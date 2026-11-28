import type { DeviceStatus, ScheduleItem, HistoryEntry, LogEntry, DeviceSettings } from '../types/database'

const BASE_STATUS: DeviceStatus = {
  lastSeen: Date.now(),
  epoch: Math.floor(Date.now() / 1000),
  uptime: 3600,
  ssid: 'Kolam-Utama',
  ip: '192.168.1.42',
  stage: 'STANDBY',
  weight: 150,
  extra: 0,
  feed_busy: false,
  feed_target: 200,
  done_ago: 1800,
  last_feed: '150g',
  temp: 27.4,
  temp_ok: true,
  temp_state: 0,
  ph: 7.12,
  ph_ok: true,
  ph_v: 1.64,
  ph_state: 0,
  ph_min: 6.5,
  ph_max: 8.5,
  t_min: 24,
  t_max: 30,
  stab_need: 60,
  valve_max_s: 2400,
  valve: 0,
  valve_want: 0,
  valve_s: 0,
  appr: 0,
  appr_id: 0,
  appr_left: 0,
  incident: false,
  stable_s: 0,
  muted: false,
  sys_level: 1,
  sys_text: '',
}

let tick = 0
export function getSimulatedStatus(): DeviceStatus {
  tick++
  const phJitter = Number((Math.sin(tick * 0.2) * 0.04).toFixed(2))
  const tempJitter = Number((Math.cos(tick * 0.15) * 0.15).toFixed(1))
  return {
    ...BASE_STATUS,
    lastSeen: Date.now(),
    epoch: Math.floor(Date.now() / 1000),
    ph: Number((7.12 + phJitter).toFixed(2)),
    temp: Number((27.4 + tempJitter).toFixed(1)),
    ph_v: Number((1.64 + phJitter * 0.1).toFixed(2)),
  }
}

export function getSimulatedSettings(): DeviceSettings {
  return {
    phMin: 6.5,
    phMax: 8.5,
    phHy: 0.3,
    tMin: 25,
    tMax: 32,
    tHy: 1,
    stableSec: 60,
    valveMaxMin: 40,
    apprMin: 5,
    alertDelaySec: 30,
    realertMin: 15,
    buzzer: true,
  }
}

export function getSimulatedSchedule(): ScheduleItem[] {
  return [
    { t: '07:00', g: 200, e: true },
    { t: '17:00', g: 200, e: true },
  ]
}

export function getSimulatedHistory(): HistoryEntry[] {
  const now = Math.floor(Date.now() / 1000)
  const entries: HistoryEntry[] = []
  for (let i = 359; i >= 0; i--) {
    entries.push({
      ts: now - i * 120,
      t: 27 + Math.sin(i * 0.05) * 2 + Math.random() * 0.3,
      p: 7.0 + Math.sin(i * 0.03) * 0.5 + Math.random() * 0.1,
    })
  }
  return entries
}

export function getSimulatedLog(): LogEntry[] {
  const now = Math.floor(Date.now() / 1000)
  const messages = [
    'Pakan 200g dimulai',
    'Pakan selesai',
    'Jadwal 1 aktif',
    'Valve dibuka',
    'Valve ditutup otomatis',
    'pH kembali normal',
    'Suhu normal',
    'Sistem dimulai ulang',
  ]
  return Array.from({ length: 20 }, (_, i) => ({
    e: now - i * 600,
    m: messages[i % messages.length] ?? '',
  }))
}
