interface StepperProps {
  activeStep: number
  extraSeconds?: number
}

const steps = ['Isi', 'Stabil', 'Salur', 'Selesai']

export default function Stepper({ activeStep, extraSeconds }: StepperProps) {
  return (
    <div className="flex items-center w-full">
      {steps.map((label, i) => {
        const stepNum = i + 1
        const isCompleted = activeStep > stepNum
        const isActive = activeStep === stepNum
        const isLast = i === steps.length - 1

        return (
          <div key={label} className={`flex items-center ${isLast ? '' : 'flex-1'}`}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`
                  flex h-8 w-8 items-center justify-center
                  rounded-full font-label text-label-sm
                  transition-all duration-base ease-out
                  ${
                    isCompleted
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : isActive
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary animate-pulse-gentle'
                        : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                  }
                `.trim()}
              >
                {isCompleted ? (
                  <span className="material-symbols-outlined text-[18px]">check</span>
                ) : stepNum}
              </div>
              <span className="text-[10px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                {label}
              </span>
              {isActive && stepNum === 3 && extraSeconds !== undefined && extraSeconds > 0 && (
                <span className="text-[10px] tabular-nums font-medium text-light-primary dark:text-dark-primary">
                  {extraSeconds}s
                </span>
              )}
            </div>

            {!isLast && (
              <div className="relative mx-1 h-0.5 flex-1 bg-light-surface-container-high dark:bg-dark-surface-container-high mb-5">
                <div
                  className="absolute inset-y-0 left-0 bg-light-primary dark:bg-dark-primary transition-all duration-base ease-out"
                  style={{
                    width: isCompleted ? '100%' : isActive ? '50%' : '0%',
                  }}
                />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
