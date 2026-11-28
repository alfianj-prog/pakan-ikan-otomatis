import { ref, push, serverTimestamp, onValue, remove, set } from 'firebase/database'
import { db } from './firebase'
import { DEVICE_PATH, COMMAND_TIMEOUT_MS } from './constants'
import type { CommandType, CommandResult } from '../types/database'

// Set global untuk tracking command aktif agar bisa dibersihkan saat halaman ditutup
const activeCommandRefs = new Set<string>()

// Saat halaman akan ditutup, bersihkan semua command yang belum diproses
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    activeCommandRefs.forEach((path) => {
      // Gunakan navigator.sendBeacon tidak bisa untuk Firebase, jadi kita remove di sini
      // Ini best-effort: jika browser menutup terlalu cepat, cleanup dilakukan saat web dibuka lagi
      try {
        remove(ref(db, path))
      } catch { /* ignore */ }
    })
  })
}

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

  const cmdPath = `${DEVICE_PATH}/commands/${commandId}`
  activeCommandRefs.add(cmdPath)

  await set(newRef, { type, payload, createdAt: serverTimestamp() })

  const resultRef = ref(db, `${DEVICE_PATH}/results/${commandId}`)

  const timeout = setTimeout(() => {
    unsubscribe()
    activeCommandRefs.delete(cmdPath)
    remove(newRef)
    onError?.('Perangkat tidak merespons')
  }, COMMAND_TIMEOUT_MS)

  const unsubscribe = onValue(resultRef, (snap) => {
    if (!snap.exists()) return
    clearTimeout(timeout)
    activeCommandRefs.delete(cmdPath)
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
    case 'feed': return `Pakan ${payload.g ?? ''} g berhasil dimulai`
    case 'tare': return 'Timbangan berhasil dinolkan (Tare)'
    case 'schedule': return 'Jadwal pakan berhasil disimpan'
    case 'settings': return 'Pengaturan batas air & alarm berhasil disimpan ke alat'
    case 'cal': {
      if (payload.reset) return 'Kalibrasi pH berhasil direset'
      return `Kalibrasi pH titik ${payload.point} berhasil dicatat`
    }
    case 'valve_on': return 'Valve berhasil dibuka'
    case 'valve_off': return 'Valve berhasil ditutup'
    case 'valve_cancel': return 'Persetujuan valve dibatalkan'
    case 'mute': return 'Alarm buzzer berhasil dibisukan'
    case 'time': return 'Waktu alat berhasil disinkronkan'
  }
}
