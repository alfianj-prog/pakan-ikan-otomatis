import { useEffect, useState } from 'react'
import { ref, onValue, query, limitToLast } from 'firebase/database'
import { db } from '../lib/firebase'
import { DEVICE_PATH, HISTORY_LIMIT } from '../lib/constants'
import { getSimulatedHistory } from '../lib/simulation'
import type { HistoryEntry } from '../types/database'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

export function useHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    if (IS_SIM) {
      setHistory(getSimulatedHistory())
      return
    }

    const historyRef = query(ref(db, `${DEVICE_PATH}/history`), limitToLast(HISTORY_LIMIT))
    const unsub = onValue(historyRef, (snap) => {
      if (!snap.exists()) return
      const entries: HistoryEntry[] = []
      snap.forEach((child) => {
        entries.push(child.val() as HistoryEntry)
      })
      setHistory(entries)
    })
    return unsub
  }, [])

  return history
}
