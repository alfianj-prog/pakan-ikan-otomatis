export const DEVICE_PATH = 'devices/main'
export const PRESENCE_THRESHOLD_MS = 15_000
export const COMMAND_TIMEOUT_MS = 12_000
export const HISTORY_LIMIT = 360
export const LOG_LIMIT = 40
export const HISTORY_INTERVAL_S = 120
export const WIB_OFFSET_H = 7

export const FEED_GRAM_MIN = 1
export const FEED_GRAM_MAX = 1000
export const SCHEDULE_GAP_MIN = 20

export const VALIDATION = {
  phMin: { min: 0, max: 14 },
  phMax: { min: 0, max: 14 },
  phHy: { min: 0, max: 2 },
  tMin: { min: -5, max: 60 },
  tMax: { min: -5, max: 60 },
  tHy: { min: 0, max: 5 },
  stableSec: { min: 1, max: 600 },
  valveMaxMin: { min: 1, max: 40 },
  apprMin: { min: 1, max: 120 },
  alertDelaySec: { min: 0, max: 600 },
  realertMin: { min: 1, max: 720 },
} as const

export const STAGE_MAP: Record<string, string> = {
  STANDBY: 'Siaga',
  ISI: 'Mengisi',
  STABIL: 'Stabil',
  BUKA2: 'Menyalurkan',
  LEMPAR: 'Menyalurkan',
  SELESAI: 'Selesai',
}

export const STAGE_STEP: Record<string, number> = {
  STANDBY: 0,
  ISI: 1,
  STABIL: 2,
  BUKA2: 3,
  LEMPAR: 3,
  SELESAI: 4,
}

export const SYS_LEVEL_LABEL: Record<number, string> = {
  1: 'Normal',
  2: 'Peringatan',
  3: 'Alarm',
}

export const PH_STATE_LABEL: Record<number, string> = {
  [-1]: 'Asam',
  0: 'Normal',
  1: 'Basa',
}

export const TEMP_STATE_LABEL: Record<number, string> = {
  [-1]: 'Rendah',
  0: 'Normal',
  1: 'Tinggi',
}

export const NAV_ITEMS = [
  { key: 'ringkasan', label: 'Ringkasan', path: '/' },
  { key: 'sensor', label: 'Sensor', path: '/sensor' },
  { key: 'pakan', label: 'Pakan', path: '/pakan' },
  { key: 'jadwal', label: 'Jadwal', path: '/jadwal' },
  { key: 'valve', label: 'Valve', path: '/valve' },
  { key: 'pengaturan', label: 'Pengaturan', path: '/pengaturan' },
  { key: 'riwayat', label: 'Riwayat', path: '/riwayat' },
] as const
