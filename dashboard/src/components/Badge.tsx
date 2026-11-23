interface ConnectionBadgeProps {
  connected: boolean
}

export function ConnectionBadge({ connected }: ConnectionBadgeProps) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
        connected
          ? 'bg-ok-soft text-on-ok-soft'
          : 'bg-bad-soft text-on-bad-soft'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          connected ? 'bg-ok animate-pulse-gentle' : 'bg-bad'
        }`}
      />
      <span className="font-label text-label-sm">
        {connected ? 'Connect' : 'Disconnect'}
      </span>
    </span>
  )
}

type StatusVariant = 'ok' | 'warn' | 'bad'

interface StatusBadgeProps {
  label: string
  variant: StatusVariant
  pulse?: boolean
}

const variantClasses: Record<StatusVariant, { bg: string; dot: string }> = {
  ok: { bg: 'bg-ok-soft text-on-ok-soft', dot: 'bg-ok' },
  warn: { bg: 'bg-warn-soft text-on-warn-soft', dot: 'bg-warn' },
  bad: { bg: 'bg-bad-soft text-on-bad-soft', dot: 'bg-bad' },
}

export function StatusBadge({ label, variant, pulse }: StatusBadgeProps) {
  const v = variantClasses[variant]
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${v.bg}`}
    >
      <span className={`w-2 h-2 rounded-full ${v.dot} ${pulse ? 'animate-pulse-gentle' : ''}`} />
      <span className="font-label text-label-sm">{label}</span>
    </span>
  )
}
