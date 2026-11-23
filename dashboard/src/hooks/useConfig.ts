import { useEffect, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '../lib/firebase'
import { DEVICE_PATH } from '../lib/constants'
import { getSimulatedSettings, getSimulatedSchedule } from '../lib/simulation'
import type { DeviceSettings, ScheduleItem } from '../types/database'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

const DEFAULT_SETTINGS: DeviceSettings = {
  phMin: 6.5, phMax: 8.5, phHy: 0.3,
  tMin: 25, tMax: 32, tHy: 1,
  stableSec: 60, valveMaxMin: 40, apprMin: 5,
  alertDelaySec: 30, realertMin: 15, buzzer: true,
}

const DEFAULT_SCHEDULE: ScheduleItem[] = [
  { t: '07:00', g: 200, e: false },
  { t: '17:00', g: 200, e: false },
]

export function useConfig() {
  const [settings, setSettings] = useState<DeviceSettings>(DEFAULT_SETTINGS)
  const [schedule, setSchedule] = useState<ScheduleItem[]>(DEFAULT_SCHEDULE)

  useEffect(() => {
    if (IS_SIM) {
      setSettings(getSimulatedSettings())
      setSchedule(getSimulatedSchedule())
      return
    }

    const settingsRef = ref(db, `${DEVICE_PATH}/config/settings`)
    const scheduleRef = ref(db, `${DEVICE_PATH}/config/schedule`)

    const unsub1 = onValue(settingsRef, (snap) => {
      if (snap.exists()) setSettings({ ...DEFAULT_SETTINGS, ...(snap.val() as Partial<DeviceSettings>) })
    })

    const unsub2 = onValue(scheduleRef, (snap) => {
      if (snap.exists()) {
        const val = snap.val()
        if (Array.isArray(val)) setSchedule(val as ScheduleItem[])
      }
    })

    return () => { unsub1(); unsub2() }
  }, [])

  return { settings, schedule }
}
