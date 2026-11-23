interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  label?: string
  id?: string
}

export default function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  id,
}: SwitchProps) {
  const switchId = id ?? `switch-${label ?? ''}`

  return (
    <label
      htmlFor={switchId}
      className={`
        inline-flex items-center gap-2 select-none
        ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
      `.trim()}
    >
      <button
        id={switchId}
        role="switch"
        type="button"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`
          relative inline-flex h-6 w-11 shrink-0
          items-center rounded-full
          transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out)]
          ${checked ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'}
        `.trim()}
      >
        <span
          className={`
            inline-block h-5 w-5 rounded-full
            bg-white shadow-sm
            transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)]
            ${checked ? 'translate-x-[22px]' : 'translate-x-[2px]'}
          `.trim()}
        />
      </button>
      {label && (
        <span className="text-sm text-[var(--text)]">{label}</span>
      )}
    </label>
  )
}
