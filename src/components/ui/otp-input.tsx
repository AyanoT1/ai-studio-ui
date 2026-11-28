import * as React from 'react'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'

export interface OtpInputProps {
  value: string
  onValueChange: (value: string) => void
  /** Number of slots (default 6). */
  length?: number
  /** Insert a visual dash after this slot index (e.g. `3` for `123 – 456`). */
  separatorAfter?: number
  /** Restrict characters to digits (`numeric`) or letters+digits (`alphanumeric`). */
  mode?: 'numeric' | 'alphanumeric'
  /** Mask characters like a PIN. */
  mask?: boolean
  disabled?: boolean
  onComplete?: (code: string) => void
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

function sanitize(raw: string, mode: 'numeric' | 'alphanumeric'): string {
  return mode === 'numeric' ? raw.replace(/\D+/g, '') : raw.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase()
}

/**
 * One-time passcode / PIN input: single-character slots with auto-advance,
 * Backspace retreat, arrow navigation, and full multi-character paste support.
 */
export function OtpInput({
  value,
  onValueChange,
  length = 6,
  separatorAfter,
  mode = 'numeric',
  mask = false,
  disabled = false,
  onComplete,
  className,
  ...fieldProps
}: OtpInputProps) {
  const { invalid, id, ...aria } = useFieldControl(fieldProps)
  const refs = React.useRef<Array<HTMLInputElement | null>>([])
  const chars = Array.from({ length }, (_, i) => value[i] ?? '')

  const emit = (nextChars: string[]) => {
    const joined = nextChars.join('').slice(0, length)
    onValueChange(joined)
    if (joined.length === length) onComplete?.(joined)
  }

  const focusSlot = (index: number) => {
    const target = refs.current[Math.max(0, Math.min(length - 1, index))]
    target?.focus()
    target?.select()
  }

  return (
    <div
      role="group"
      aria-label={aria['aria-label'] ?? 'Verification code'}
      className={cn('inline-flex flex-wrap items-center gap-1.5', className)}
    >
      {chars.map((ch, i) => (
        <React.Fragment key={i}>
          <input
            ref={(el) => {
              refs.current[i] = el
            }}
            id={i === 0 ? id : undefined}
            type={mask ? 'password' : 'text'}
            inputMode={mode === 'numeric' ? 'numeric' : 'text'}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            disabled={disabled}
            value={ch}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-describedby={aria['aria-describedby']}
            aria-invalid={aria['aria-invalid']}
            aria-required={aria['aria-required']}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const cleaned = sanitize(e.target.value, mode)
              if (!cleaned) {
                const next = [...chars]
                next[i] = ''
                emit(next)
                return
              }
              // Handle multi-character autofill or paste via onChange.
              const next = [...chars]
              for (let offset = 0; offset < cleaned.length && i + offset < length; offset += 1) {
                next[i + offset] = cleaned[offset]
              }
              emit(next)
              focusSlot(Math.min(length - 1, i + cleaned.length))
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') {
                e.preventDefault()
                const next = [...chars]
                if (next[i]) {
                  next[i] = ''
                  emit(next)
                } else if (i > 0) {
                  next[i - 1] = ''
                  emit(next)
                  focusSlot(i - 1)
                }
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                focusSlot(i - 1)
              } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                focusSlot(i + 1)
              }
            }}
            onPaste={(e) => {
              const pasted = sanitize(e.clipboardData.getData('text'), mode)
              if (!pasted) return
              e.preventDefault()
              const next = [...chars]
              for (let offset = 0; offset < pasted.length && i + offset < length; offset += 1) {
                next[i + offset] = pasted[offset]
              }
              emit(next)
              focusSlot(Math.min(length - 1, i + pasted.length))
            }}
            className={cn(
              'h-11 w-10 rounded-xl bg-surface-container-high text-center font-mono text-[16px] font-semibold tabular-nums text-on-surface transition-[box-shadow,background-color] duration-100 outline-none',
              'hover:bg-surface-container-highest/80 focus:bg-surface-container-highest focus:ring-2 focus:ring-primary-ink',
              ch && 'ring-1 ring-outline-variant',
              invalid && 'ring-[1.5px] ring-danger focus:ring-danger',
              'disabled:cursor-not-allowed disabled:opacity-45'
            )}
          />
          {separatorAfter !== undefined && i === separatorAfter - 1 && (
            <span aria-hidden="true" className="px-0.5 font-mono text-sm text-on-surface-muted select-none">
              –
            </span>
          )}
        </React.Fragment>
      ))}
    </div>
  )
}
