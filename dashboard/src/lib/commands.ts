import { ref, push, serverTimestamp, onValue, remove } from 'firebase/database'
import { db } from './firebase'
import { DEVICE_PATH, COMMAND_TIMEOUT_MS } from './constants'
import type { CommandType, CommandResult } from '../types/database'

interface SendCommandOptions {
  type: CommandType
  payload: Record<string, unknown>
  onSuccess?: (result: CommandResult) => void
  onError?: (message: string) => void
}

export async function sendCommand({ type, payload, onSuccess, onError }: SendCommandOptions) {
  const commandsRef = ref(db, `${DEVICE_PATH}/commands`)
  const newRef = push(commandsRef)
  const commandId = newRef.key
  if (!commandId) {
    onError?.('Gagal membuat perintah')
    return
  }

  await import('firebase/database').then(({ set }) =>
    set(newRef, { type, payload, createdAt: serverTimestamp() })
  )

  const resultRef = ref(db, `${DEVICE_PATH}/results/${commandId}`)

  const timeout = setTimeout(() => {
    unsubscribe()
    remove(newRef)
    onError?.('Perangkat tidak merespons')
  }, COMMAND_TIMEOUT_MS)

  const unsubscribe = onValue(resultRef, (snap) => {
    if (!snap.exists()) return
    clearTimeout(timeout)
    const result = snap.val() as CommandResult
    if (result.ok) {
      onSuccess?.(result)
    } else {
      onError?.(result.err ?? 'Gagal')
    }
    remove(resultRef)
    unsubscribe()
  })
}

export function getSuccessToast(type: CommandType, payload: Record<string, unknown>): string {
  switch (type) {
    case 'feed': return `Pakan ${payload.g ?? ''} g dimulai`
    case 'tare': return 'Tare selesai'
    case 'schedule': return 'Jadwal tersimpan'
    case 'settings': return 'Tersimpan'
    case 'cal': {
      if (payload.reset) return 'Kalibrasi direset'
      return `Titik ${payload.point} dicatat`
    }
    case 'valve_on': return 'Valve dibuka'
    case 'valve_off': return 'Valve ditutup'
    case 'valve_cancel': return 'Dibatalkan'
    case 'mute': return 'Alarm dibisukan'
    case 'time': return 'Waktu alat disinkronkan'
  }
}
