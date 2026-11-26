import { useEffect, useState } from 'react'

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

export function useClock(_epoch?: number) {
  const [display, setDisplay] = useState(getNowWIB)

  useEffect(() => {
    setDisplay(getNowWIB())
    const id = setInterval(() => {
      setDisplay(getNowWIB())
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return display
}
