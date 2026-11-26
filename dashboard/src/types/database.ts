export interface DeviceStatus {
  lastSeen: number
  epoch: number
  uptime: number
  ssid: string
  ip: string
  stage: 'STANDBY' | 'ISI' | 'STABIL' | 'BUKA2' | 'LEMPAR' | 'SELESAI'
  weight: number
  extra: number
  feed_busy: boolean
  feed_target: number
  done_ago: number
  last_feed: string
  temp: number
  temp_ok: boolean
  temp_state: number
  ph: number
  ph_ok: boolean
  ph_v: number
  ph_state: number
  ph_min: number
  ph_max: number
  t_min: number
  t_max: number
  stab_need: number
  valve_max_s: number
  valve: number
  valve_want: number
  valve_s: number
  appr: number
  appr_id: number
  appr_left: number
  incident: boolean
  stable_s: number
  muted: boolean
  sys_level: number
  sys_text: string
}

export interface DeviceSettings {
  phMin: number
  phMax: number
  phHy: number
  tMin: number
  tMax: number
  tHy: number
  stableSec: number
  valveMaxMin: number
  apprMin: number
  alertDelaySec: number
  realertMin: number
  buzzer: boolean
}

export interface ScheduleItem {
  t: string
  g: number
  e: boolean
}

export interface HistoryEntry {
  ts: number
  t: number | null
  p: number | null
}

export interface LogEntry {
  e: number
  m: string
}

export interface CommandResult {
  ok: boolean
  err?: string
  v?: number
  slope?: number
  offset?: number
  at: number
}

export type CommandType =
  | 'feed'
  | 'tare'
  | 'schedule'
  | 'settings'
  | 'cal'
  | 'valve_on'
  | 'valve_off'
  | 'valve_cancel'
  | 'mute'
  | 'time'

export interface Command {
  type: CommandType
  payload: Record<string, unknown>
  createdAt: unknown
}
