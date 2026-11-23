interface TimeInputProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  label?: string
  error?: string
}

export default function TimeInput({
  value,
  onChange,
  disabled = false,
  label,
  error,
}: TimeInputProps) {
  const parts = value.split(':')
  const hh = parts[0] ?? '00'
  const mm = parts[1] ?? '00'

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 2)
    const num = Math.min(Number(raw), 23)
    const padded = raw.length === 0 ? '' : String(num).padStart(2, '0')
    onChange(`${padded || '00'}:${mm}`)
  }

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 2)
    const num = Math.min(Number(raw), 59)
    const padded = raw.length === 0 ? '' : String(num).padStart(2, '0')
    onChange(`${hh}:${padded || '00'}`)
  }

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-[var(--text-muted)]">{label}</label>
      )}
      <div className="inline-flex items-center gap-0">
        <input
          type="text"
          inputMode="numeric"
          value={hh}
          onChange={handleHourChange}
          disabled={disabled}
          maxLength={2}
          placeholder="HH"
          className="
            h-[44px] w-12 rounded-l-[var(--radius-md)]
            border border-[var(--border)]
            bg-[var(--surface)] text-center text-sm
            font-medium tabular-nums text-[var(--text)]
            outline-none
            disabled:opacity-40
          "
          aria-label="Jam"
        />
        <span className="flex h-[44px] items-center border-y border-[var(--border)] bg-[var(--surface)] px-1 text-[var(--text-muted)]">
          :
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={mm}
          onChange={handleMinuteChange}
          disabled={disabled}
          maxLength={2}
          placeholder="MM"
          className="
            h-[44px] w-12 rounded-r-[var(--radius-md)]
            border border-[var(--border)]
            bg-[var(--surface)] text-center text-sm
            font-medium tabular-nums text-[var(--text)]
            outline-none
            disabled:opacity-40
          "
          aria-label="Menit"
        />
      </div>
      {error && (
        <p className="text-xs text-[var(--bad)]">{error}</p>
      )}
    </div>
  )
}
