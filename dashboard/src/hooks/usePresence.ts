import { useEffect, useState, useRef, useCallback } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '../lib/firebase'
import { PRESENCE_THRESHOLD_MS } from '../lib/constants'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

export function usePresence(lastSeen: number) {
  const [connected, setConnected] = useState(false)
  const [serverOffset, setServerOffset] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined)

  useEffect(() => {
    if (IS_SIM) {
      setConnected(true)
      return
    }

    const offsetRef = ref(db, '.info/serverTimeOffset')
    const unsub = onValue(offsetRef, (snap) => {
      setServerOffset((snap.val() as number) ?? 0)
    })
    return unsub
  }, [])

  const checkPresence = useCallback(() => {
    if (!lastSeen) {
      setConnected(false)
      return
    }
    const now = Date.now() + serverOffset
    const isOnline = (now - lastSeen) <= PRESENCE_THRESHOLD_MS
    setConnected(isOnline)
  }, [lastSeen, serverOffset])

  useEffect(() => {
    checkPresence()
    intervalRef.current = setInterval(checkPresence, 1000)
    return () => clearInterval(intervalRef.current)
  }, [checkPresence])

  return connected
}
