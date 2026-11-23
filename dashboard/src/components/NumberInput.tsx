interface NumberInputProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  error?: string
  chips?: number[]
  label?: string
}

export default function NumberInput({
  value,
  onChange,
  min = 0,
  max = Infinity,
  step = 1,
  disabled = false,
  error,
  chips,
  label,
}: NumberInputProps) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v))

  const handleDecrement = () => {
    if (!disabled) onChange(clamp(value - step))
  }

  const handleIncrement = () => {
    if (!disabled) onChange(clamp(value + step))
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw === '') return
    const parsed = Number(raw)
    if (!Number.isNaN(parsed)) onChange(clamp(parsed))
  }

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{label}</label>
      )}
      <div className="flex items-center gap-0">
        <button
          type="button"
          onClick={handleDecrement}
          disabled={disabled || value <= min}
          className="
            flex h-[44px] w-[44px] items-center justify-center
            rounded-l-lg
            border border-light-outline-variant dark:border-dark-outline-variant
            bg-light-surface-container dark:bg-dark-surface-container
            text-light-on-surface dark:text-dark-on-surface
            transition-colors duration-fast
            hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high
            disabled:opacity-40 disabled:cursor-not-allowed
          "
          aria-label="Kurangi"
        >
          <span className="material-symbols-outlined text-[20px]">remove</span>
        </button>
        <input
          type="number"
          value={value}
          onChange={handleInputChange}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className="
            h-[44px] w-20 border-y border-light-outline-variant dark:border-dark-outline-variant
            bg-light-surface dark:bg-dark-surface text-center
            font-mono text-mono-sm tabular-nums text-light-on-surface dark:text-dark-on-surface
            outline-none
            disabled:opacity-40
            [&::-webkit-inner-spin-button]:appearance-none
            [&::-webkit-outer-spin-button]:appearance-none
            [-moz-appearance:textfield]
          "
        />
        <button
          type="button"
          onClick={handleIncrement}
          disabled={disabled || value >= max}
          className="
            flex h-[44px] w-[44px] items-center justify-center
            rounded-r-lg
            border border-light-outline-variant dark:border-dark-outline-variant
            bg-light-surface-container dark:bg-dark-surface-container
            text-light-on-surface dark:text-dark-on-surface
            transition-colors duration-fast
            hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high
            disabled:opacity-40 disabled:cursor-not-allowed
          "
          aria-label="Tambah"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
        </button>
      </div>

      {chips && chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={disabled}
              onClick={() => onChange(clamp(chip))}
              className={`
                rounded-full px-3 py-1 font-label text-label-sm
                transition-colors duration-fast
                ${
                  value === chip
                    ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                    : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                }
                disabled:opacity-40 disabled:cursor-not-allowed
              `.trim()}
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="font-label text-label-sm text-bad">{error}</p>
      )}
    </div>
  )
}
