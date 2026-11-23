import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
  fullWidth?: boolean
  children: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'text-light-on-primary dark:text-dark-on-primary bg-light-primary dark:bg-dark-primary hover:brightness-110 disabled:opacity-50',
  secondary:
    'text-light-on-surface dark:text-dark-on-surface bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50',
  danger:
    'text-white bg-bad hover:brightness-110 disabled:opacity-50',
  ghost:
    'text-light-on-surface-variant dark:text-dark-on-surface-variant bg-transparent hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-50',
}

export default function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  children,
  onClick,
  className = '',
  ...rest
}: ButtonProps) {
  const [showSuccess, setShowSuccess] = useState(false)

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (loading || disabled || showSuccess) return
    onClick?.(e)
  }

  const triggerSuccess = () => {
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 1200)
  }

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={handleClick}
      className={`
        inline-flex items-center justify-center gap-2
        min-h-[44px] min-w-[44px] px-4 py-2
        rounded-lg
        font-label text-label-lg
        transition-all duration-fast ease-out
        select-none
        active:scale-[0.97]
        ${variantClasses[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `.trim()}
      {...rest}
      ref={(el) => {
        if (el) (el as HTMLButtonElement & { triggerSuccess: () => void }).triggerSuccess = triggerSuccess
      }}
    >
      {loading ? (
        <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
      ) : showSuccess ? (
        <span className="material-symbols-outlined text-[18px]">check</span>
      ) : (
        children
      )}
    </button>
  )
}
