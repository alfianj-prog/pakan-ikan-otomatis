import { useEffect, useState, useRef } from 'react'
import { formatTimeWIB } from '../lib/format'

export function getNowWIB(): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date()).replace(/\./g, ':')
  } catch {
    const now = new Date()
    const utc = now.getTime() + now.getTimezoneOffset() * 60000
    const wib = new Date(utc + 7 * 3600000)
    const h = String(wib.getHours()).padStart(2, '0')
    const m = String(wib.getMinutes()).padStart(2, '0')
    const s = String(wib.getSeconds()).padStart(2, '0')
    return `${h}:${m}:${s}`
  }
}

export function useClock(epoch?: number) {
  const [display, setDisplay] = useState(getNowWIB)
  const baseRef = useRef<{ epoch?: number; capturedAt: number }>({ epoch: undefined, capturedAt: Date.now() })

  useEffect(() => {
    const nowSec = Date.now() / 1000
    // Hanya gunakan epoch dari ESP32 jika valid dan mendekati waktu real time (selisih < 1 hari).
    // Abaikan data dummy masa lampau dari template database.
    if (epoch && Math.abs(nowSec - epoch) < 86400) {
      baseRef.current = { epoch, capturedAt: Date.now() }
    } else {
      baseRef.current = { epoch: undefined, capturedAt: Date.now() }
    }
  }, [epoch])

  useEffect(() => {
    const tick = () => {
      const { epoch: base, capturedAt } = baseRef.current
      if (base) {
        const elapsed = Math.floor((Date.now() - capturedAt) / 1000)
        setDisplay(formatTimeWIB(base + elapsed))
      } else {
        // Jam realtime WIB
        setDisplay(getNowWIB())
      }
    }

    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return display
}
