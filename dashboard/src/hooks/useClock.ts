import { useEffect, useState, useRef } from 'react'
import { formatTimeWIB } from '../lib/format'

export function useClock(epoch: number) {
  const [display, setDisplay] = useState(() => formatTimeWIB(epoch))
  const baseRef = useRef({ epoch, capturedAt: Date.now() })

  useEffect(() => {
    if (epoch) {
      baseRef.current = { epoch, capturedAt: Date.now() }
    }
  }, [epoch])

  useEffect(() => {
    const tick = () => {
      const { epoch: base, capturedAt } = baseRef.current
      if (!base) {
        setDisplay('--:--:--')
        return
      }
      const elapsed = Math.floor((Date.now() - capturedAt) / 1000)
      setDisplay(formatTimeWIB(base + elapsed))
    }

    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return display
}
