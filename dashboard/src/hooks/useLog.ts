import { useEffect, useState } from 'react'
import { ref, onValue, query, limitToLast } from 'firebase/database'
import { db } from '../lib/firebase'
import { DEVICE_PATH, LOG_LIMIT } from '../lib/constants'
import { getSimulatedLog } from '../lib/simulation'
import type { LogEntry } from '../types/database'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

export function useLog() {
  const [logs, setLogs] = useState<LogEntry[]>([])

  useEffect(() => {
    if (IS_SIM) {
      setLogs(getSimulatedLog())
      return
    }

    const logRef = query(ref(db, `${DEVICE_PATH}/log`), limitToLast(LOG_LIMIT))
    const unsub = onValue(logRef, (snap) => {
      if (!snap.exists()) return
      const entries: LogEntry[] = []
      snap.forEach((child) => {
        entries.push(child.val() as LogEntry)
      })
      entries.reverse()
      setLogs(entries)
    })
    return unsub
  }, [])

  return logs
}
