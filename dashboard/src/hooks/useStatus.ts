import { useEffect, useState, useRef } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '../lib/firebase'
import { DEVICE_PATH } from '../lib/constants'
import { getSimulatedStatus } from '../lib/simulation'
import type { DeviceStatus } from '../types/database'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

const DEFAULT_STATUS: DeviceStatus = {
  lastSeen: 0, epoch: 0, uptime: 0, ssid: '', ip: '',
  stage: 'STANDBY', weight: 0, extra: 0,
  feed_busy: false, feed_target: 0, done_ago: -1, last_feed: '',
  temp: 0, temp_ok: false, temp_state: 0,
  ph: 0, ph_ok: false, ph_v: 0, ph_state: 0,
  ph_min: 6.5, ph_max: 8.5, t_min: 25, t_max: 32,
  stab_need: 60, valve_max_s: 2400,
  valve: 1, valve_want: 0, valve_s: 0,
  appr: 0, appr_id: 0, appr_left: 0,
  incident: false, stable_s: 0, muted: false,
  sys_level: 1, sys_text: '',
}

export function useStatus() {
  const [status, setStatus] = useState<DeviceStatus>(DEFAULT_STATUS)
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined)

  useEffect(() => {
    if (IS_SIM) {
      setStatus(getSimulatedStatus())
      intervalRef.current = setInterval(() => setStatus(getSimulatedStatus()), 3000)
      return () => clearInterval(intervalRef.current)
    }

    const statusRef = ref(db, `${DEVICE_PATH}/status`)
    const unsub = onValue(statusRef, (snap) => {
      if (snap.exists()) {
        setStatus({ ...DEFAULT_STATUS, ...(snap.val() as Partial<DeviceStatus>) })
      }
    })
    return unsub
  }, [])

  return status
}
