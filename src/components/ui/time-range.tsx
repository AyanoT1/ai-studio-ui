import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'
import { Icon } from './icon'

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

export interface TimeRangeValue {
  /** Minutes from midnight (0–1439), e.g. `540` for `09:00`. */
  start: number
  /** Minutes from midnight (0–1439), e.g. `1050` for `17:30`. */
  end: number
}

function clampMod(n: number, mod: number): number {
  return ((n % mod) + mod) % mod
}

export function formatMinutes24(total: number): string {
  const m = clampMod(Math.round(total), 1440)
  const hh = String(Math.floor(m / 60)).padStart(2, '0')
  const mm = String(m % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function formatDuration(start: number, end: number, allowOvernight: boolean): { text: string; overnight: boolean; valid: boolean } {
  const s = clampMod(Math.round(start), 1440)
  const e = clampMod(Math.round(end), 1440)
  if (e === s) return { text: '0m', overnight: false, valid: false }
  if (e < s && !allowOvernight) return { text: 'Invalid', overnight: false, valid: false }
  const overnight = e < s
  const diff = overnight ? 1440 - s + e : e - s
  const hrs = Math.floor(diff / 60)
  const mins = diff % 60
  const text = hrs > 0 && mins > 0 ? `${hrs}h ${mins}m` : hrs > 0 ? `${hrs}h` : `${mins}m`
  return { text, overnight, valid: true }
}

export interface TimeRangePreset {
  label: string
  start: number
  end: number
}

export const DEFAULT_TIME_PRESETS: TimeRangePreset[] = [
  { label: 'Morning', start: 9 * 60, end: 12 * 60 },
  { label: 'Workday', start: 9 * 60, end: 17 * 60 + 30 },
  { label: 'Afternoon', start: 13 * 60, end: 18 * 60 },
  { label: 'Evening', start: 18 * 60, end: 22 * 60 },
  { label: 'Night shift', start: 22 * 60, end: 6 * 60 },
]

/* -------------------------------------------------------------------------- */
/* Single 2-digit keyboard segment (HH or MM)                                  */
/* -------------------------------------------------------------------------- */

function TimeSegment({
  value,
  min,
  max,
  step = 1,
  label,
  disabled,
  inputRef,
  onChange,
  onNext,
  onPrev,
}: {
  value: number
  min: number
  max: number
  step?: number
  label: string
  disabled?: boolean
  inputRef: React.Ref<HTMLButtonElement>
  onChange: (next: number) => void
  onNext?: () => void
  onPrev?: () => void
}) {
  const pendingRef = React.useRef<string>('')
  const timerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const resetPending = () => {
    pendingRef.current = ''
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const handleKeyDown: React.KeyboardEventHandler<HTMLButtonElement> = (e) => {
    if (disabled) return
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      resetPending()
      const range = max - min + 1
      onChange(min + clampMod(value - min + step, range))
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      resetPending()
      const range = max - min + 1
      onChange(min + clampMod(value - min - step, range))
      return
    }
    if (e.key === 'ArrowRight' || e.key === ':') {
      e.preventDefault()
      resetPending()
      onNext?.()
      return
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      resetPending()
      onPrev?.()
      return
    }
    if (e.key === 'Backspace') {
      e.preventDefault()
      resetPending()
      onChange(min)
      onPrev?.()
      return
    }
    if (/^\d$/.test(e.key)) {
      e.preventDefault()
      const nextStr = (pendingRef.current + e.key).slice(-2)
      const num = Number(nextStr)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        pendingRef.current = ''
      }, 900)

      if (nextStr.length === 1) {
        // Auto-advance immediately if no valid 2-digit number can start with this digit (e.g. `3` in hours, `6` in minutes).
        const maxFirstDigit = Math.floor(max / 10)
        if (num > maxFirstDigit) {
          onChange(Math.min(max, num))
          resetPending()
          onNext?.()
        } else {
          pendingRef.current = nextStr
          onChange(Math.min(max, num))
        }
      } else {
        const clamped = Math.max(min, Math.min(max, num))
        onChange(clamped)
        resetPending()
        onNext?.()
      }
    }
  }

  return (
    <button
      ref={inputRef}
      type="button"
      role="spinbutton"
      disabled={disabled}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={String(value).padStart(2, '0')}
      onBlur={resetPending}
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex h-7 w-[2.15ch] cursor-pointer items-center justify-center rounded-md px-0.5 font-mono text-[13.5px] font-medium tabular-nums text-on-surface transition-colors outline-none',
        'hover:bg-surface-container-highest focus:bg-primary-container focus:text-on-primary-container focus:inset-ring focus:inset-ring-primary-container-edge',
        'disabled:cursor-not-allowed'
      )}
    >
      {String(value).padStart(2, '0')}
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/* TimeRangeInput — HH:MM → HH:MM in a single box                              */
/* -------------------------------------------------------------------------- */

export interface TimeRangeInputProps {
  value: TimeRangeValue
  onValueChange: (next: TimeRangeValue) => void
  /** Allow end < start as an overnight shift (shows `+1d` badge). Default `true`. */
  allowOvernight?: boolean
  /** Minute step for ArrowUp/Down and popover options (default `15`). */
  stepMinutes?: number
  presets?: TimeRangePreset[]
  disabled?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

/**
 * Single-box `HH:MM → HH:MM` hour-range selector:
 * - Type directly across all 4 segments (`09301730` auto-advances across `HH:MM → HH:MM`)
 * - `ArrowUp`/`Down` steps hours or minutes; `ArrowLeft`/`Right` moves between segments
 * - Optional quick-pick popover with presets & scrollable start/end times for touch users
 * - Live duration readout (`8h 30m`) and overnight (`+1d`) badge support
 */
export function TimeRangeInput({
  value,
  onValueChange,
  allowOvernight = true,
  stepMinutes = 15,
  presets = DEFAULT_TIME_PRESETS,
  disabled = false,
  className,
  ...fieldProps
}: TimeRangeInputProps) {
  const { invalid: fieldInvalid, id, ...aria } = useFieldControl(fieldProps)
  const [open, setOpen] = React.useState(false)
  const segRefs = React.useRef<Array<HTMLButtonElement | null>>([null, null, null, null])

  const start = clampMod(Math.round(value.start), 1440)
  const end = clampMod(Math.round(value.end), 1440)
  const sH = Math.floor(start / 60)
  const sM = start % 60
  const eH = Math.floor(end / 60)
  const eM = end % 60

  const duration = formatDuration(start, end, allowOvernight)
  const isInvalid = fieldInvalid || !duration.valid

  const slotStep = Math.max(5, Math.min(60, stepMinutes))
  const timeSlots = React.useMemo(() => {
    const out: number[] = []
    for (let m = 0; m < 1440; m += slotStep) out.push(m)
    return out
  }, [slotStep])

  const focusSeg = (idx: number) => segRefs.current[idx]?.focus()

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <div
        id={id}
        role="group"
        aria-label={aria['aria-label'] ?? 'Time range'}
        aria-describedby={aria['aria-describedby']}
        aria-invalid={isInvalid || undefined}
        className={cn(
          'flex h-(--control-h) w-full min-w-0 items-center gap-1.5 rounded-xl bg-surface-container-high pl-3 pr-1.5 transition-[box-shadow,background-color] duration-100',
          'hover:bg-surface-container-highest/75 focus-within:bg-surface-container-highest focus-within:ring-2 focus-within:ring-primary-ink',
          open && 'ring-2 ring-primary-ink',
          isInvalid && 'ring-[1.5px] ring-danger focus-within:ring-danger',
          disabled && 'pointer-events-none opacity-45 grayscale',
          className
        )}
      >
        <Icon name="schedule" size={17} className="shrink-0 text-on-surface-variant" />

        {/* Single-box HH:MM -> HH:MM segments */}
        <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TimeSegment
            inputRef={(el) => { segRefs.current[0] = el }}
            value={sH}
            min={0}
            max={23}
            label="Start hour"
            disabled={disabled}
            onChange={(h) => onValueChange({ start: h * 60 + sM, end })}
            onNext={() => focusSeg(1)}
          />
          <span aria-hidden="true" className="font-mono text-[13px] text-on-surface-muted select-none">:</span>
          <TimeSegment
            inputRef={(el) => { segRefs.current[1] = el }}
            value={sM}
            min={0}
            max={59}
            step={stepMinutes}
            label="Start minute"
            disabled={disabled}
            onChange={(m) => onValueChange({ start: sH * 60 + m, end })}
            onPrev={() => focusSeg(0)}
            onNext={() => focusSeg(2)}
          />

          <Icon name="arrow_forward" size={14} className="mx-1 shrink-0 text-on-surface-muted" />

          <TimeSegment
            inputRef={(el) => { segRefs.current[2] = el }}
            value={eH}
            min={0}
            max={23}
            label="End hour"
            disabled={disabled}
            onChange={(h) => onValueChange({ start, end: h * 60 + eM })}
            onPrev={() => focusSeg(1)}
            onNext={() => focusSeg(3)}
          />
          <span aria-hidden="true" className="font-mono text-[13px] text-on-surface-muted select-none">:</span>
          <TimeSegment
            inputRef={(el) => { segRefs.current[3] = el }}
            value={eM}
            min={0}
            max={59}
            step={stepMinutes}
            label="End minute"
            disabled={disabled}
            onChange={(m) => onValueChange({ start, end: eH * 60 + m })}
            onPrev={() => focusSeg(2)}
          />

          {duration.overnight && (
            <span className="ml-1 shrink-0 rounded-full bg-warning-container px-1.5 py-0.5 font-mono text-[10px] font-semibold text-on-warning-container">
              +1d
            </span>
          )}
        </div>

        {/* Live duration pill */}
        <span
          className={cn(
            'hidden shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums sm:inline-flex',
            duration.valid
              ? 'bg-surface-container text-on-surface-variant'
              : 'bg-danger-container text-on-danger-container'
          )}
        >
          {duration.text}
        </span>

        {/* Touch-friendly quick-pick popover trigger */}
        <PopoverPrimitive.Trigger asChild disabled={disabled}>
          <button
            type="button"
            aria-label="Open time range picker"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
          >
            <Icon name="expand_more" size={18} className={cn('transition-transform duration-150', open && 'rotate-180')} />
          </button>
        </PopoverPrimitive.Trigger>
      </div>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={6}
          collisionPadding={8}
          className="m3-pop z-50 w-[min(92vw,310px)] space-y-3 rounded-2xl bg-surface-container-high p-3 text-on-surface shadow-xl ring-1 ring-outline-variant outline-none"
        >
          {/* Quick presets */}
          {presets.length > 0 && (
            <div className="space-y-1.5">
              <span className="type-label text-on-surface-muted">Quick ranges</span>
              <div className="flex flex-wrap gap-1">
                {presets.map((p) => {
                  const active = p.start === start && p.end === end
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        onValueChange({ start: p.start, end: p.end })
                        setOpen(false)
                      }}
                      className={cn(
                        'cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                        active
                          ? 'bg-primary-container text-on-primary-container inset-ring inset-ring-primary-container-edge'
                          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'
                      )}
                    >
                      {p.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Start / End scrollable columns */}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { title: 'Start', current: start, pick: (m: number) => onValueChange({ start: m, end }) },
                { title: 'End', current: end, pick: (m: number) => onValueChange({ start, end: m }) },
              ] as const
            ).map((col) => (
              <div key={col.title} className="space-y-1">
                <span className="type-label block px-1 text-on-surface-muted">{col.title}</span>
                <div className="max-h-44 overflow-y-auto rounded-xl bg-surface-container p-1">
                  {timeSlots.map((m) => {
                    const selected = m === col.current
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => col.pick(m)}
                        className={cn(
                          'flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1 font-mono text-[12px] tabular-nums transition-colors',
                          selected
                            ? 'bg-primary-container font-semibold text-on-primary-container'
                            : 'text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'
                        )}
                      >
                        <span>{formatMinutes24(m)}</span>
                        {selected && <Icon name="check" size={13} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/* -------------------------------------------------------------------------- */
/* RangeInput — generic [from] → [to] inside a single tonal box                */
/* -------------------------------------------------------------------------- */

export interface RangeInputProps {
  from: string
  to: string
  onChange: (next: { from: string; to: string }) => void
  fromPlaceholder?: string
  toPlaceholder?: string
  prefix?: string
  suffix?: string
  icon?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  disabled?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

/**
 * Generic single-box `from → to` range field (price `$20 → $150`, ports
 * `8000 → 8080`, latency `10 → 250 ms`, temperature, etc.).
 */
export function RangeInput({
  from,
  to,
  onChange,
  fromPlaceholder = 'Min',
  toPlaceholder = 'Max',
  prefix,
  suffix,
  icon,
  inputMode = 'decimal',
  disabled = false,
  className,
  ...fieldProps
}: RangeInputProps) {
  const { invalid, id, ...aria } = useFieldControl(fieldProps)
  return (
    <div
      role="group"
      aria-label={aria['aria-label'] ?? 'Range'}
      aria-describedby={aria['aria-describedby']}
      className={cn(
        'flex h-(--control-h) w-full min-w-0 items-center gap-1.5 rounded-xl bg-surface-container-high px-3 transition-[box-shadow,background-color] duration-100',
        'hover:bg-surface-container-highest/75 focus-within:bg-surface-container-highest focus-within:ring-2 focus-within:ring-primary-ink',
        invalid && 'ring-[1.5px] ring-danger focus-within:ring-danger',
        disabled && 'pointer-events-none opacity-45 grayscale',
        className
      )}
    >
      {icon && <Icon name={icon} size={17} className="shrink-0 text-on-surface-variant" />}
      {prefix && <span className="shrink-0 font-mono text-[13px] text-on-surface-muted select-none">{prefix}</span>}
      <input
        id={id}
        type="text"
        size={1}
        inputMode={inputMode}
        disabled={disabled}
        value={from}
        placeholder={fromPlaceholder}
        aria-label={fromPlaceholder}
        onChange={(e) => onChange({ from: e.target.value, to })}
        className="h-full w-0 min-w-0 flex-1 bg-transparent font-mono text-[13.5px] tabular-nums text-on-surface placeholder:text-on-surface-muted outline-none"
      />
      <Icon name="arrow_forward" size={14} className="shrink-0 text-on-surface-muted" />
      {prefix && <span className="shrink-0 font-mono text-[13px] text-on-surface-muted select-none">{prefix}</span>}
      <input
        type="text"
        size={1}
        inputMode={inputMode}
        disabled={disabled}
        value={to}
        placeholder={toPlaceholder}
        aria-label={toPlaceholder}
        onChange={(e) => onChange({ from, to: e.target.value })}
        className="h-full w-0 min-w-0 flex-1 bg-transparent font-mono text-[13.5px] tabular-nums text-on-surface placeholder:text-on-surface-muted outline-none"
      />
      {suffix && <span className="shrink-0 font-mono text-[12px] text-on-surface-muted select-none">{suffix}</span>}
    </div>
  )
}
