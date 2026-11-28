import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import type { DateRange } from 'react-day-picker'
import { cn } from '@/lib/utils'
import { Calendar } from './calendar'
import { Icon } from './icon'
import { useFieldControl } from './field'

export type { DateRange }

const fmtDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const fmtShort = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function TriggerButton({
  open,
  invalid,
  className,
  children,
  hasValue,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { open: boolean; invalid: boolean; hasValue: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'flex h-(--control-h) w-full cursor-pointer items-center gap-2 rounded-xl bg-surface-container-high px-3 text-left text-[13.5px] tabular-nums text-on-surface transition-[box-shadow,background-color] duration-100 outline-none',
        'hover:bg-surface-container-highest/75 focus-visible:ring-2 focus-visible:ring-primary-ink',
        open && 'ring-2 ring-primary-ink',
        invalid && 'ring-[1.5px] ring-danger',
        'disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale',
        className
      )}
    >
      <Icon name="calendar_today" size={17} className="text-on-surface-variant" />
      <span className={cn('flex-1 truncate', !hasValue && 'text-on-surface-muted')}>{children}</span>
    </button>
  )
}

const PANEL =
  'm3-pop z-50 rounded-2xl bg-surface-container-high p-3 text-on-surface shadow-xl ring-1 ring-outline-variant outline-none'

export interface DatePickerProps {
  value: Date | undefined
  onValueChange: (date: Date | undefined) => void
  placeholder?: string
  disabled?: boolean
  fromDate?: Date
  toDate?: Date
  className?: string
  id?: string
  'aria-describedby'?: string
}

export function DatePicker({ value, onValueChange, placeholder = 'Pick a date', disabled, fromDate, toDate, className, ...rest }: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const { invalid, ...aria } = useFieldControl({ id: rest.id, 'aria-describedby': rest['aria-describedby'] })
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <TriggerButton open={open} invalid={invalid} hasValue={Boolean(value)} className={className} {...aria}>
          {value ? fmtDay.format(value) : placeholder}
        </TriggerButton>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content align="start" sideOffset={6} className={PANEL}>
          <Calendar
            mode="single"
            selected={value}
            defaultMonth={value}
            onSelect={(d) => {
              onValueChange(d)
              setOpen(false)
            }}
            disabled={[...(fromDate ? [{ before: fromDate }] : []), ...(toDate ? [{ after: toDate }] : [])]}
            autoFocus
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

export interface RangePreset {
  label: string
  range: () => DateRange
}

export const DEFAULT_RANGE_PRESETS: RangePreset[] = [
  { label: 'Today', range: () => ({ from: startOfDay(new Date()), to: startOfDay(new Date()) }) },
  { label: 'Last 7 days', range: () => ({ from: addDays(startOfDay(new Date()), -6), to: startOfDay(new Date()) }) },
  { label: 'Last 30 days', range: () => ({ from: addDays(startOfDay(new Date()), -29), to: startOfDay(new Date()) }) },
  {
    label: 'This month',
    range: () => {
      const t = startOfDay(new Date())
      return { from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }
    },
  },
  {
    label: 'Last month',
    range: () => {
      const t = new Date()
      return { from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) }
    },
  },
  {
    label: 'This quarter',
    range: () => {
      const t = startOfDay(new Date())
      return { from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1), to: t }
    },
  },
  {
    label: 'Year to date',
    range: () => {
      const t = startOfDay(new Date())
      return { from: new Date(t.getFullYear(), 0, 1), to: t }
    },
  },
]

export interface DateRangePickerProps {
  value: DateRange | undefined
  onValueChange: (range: DateRange | undefined) => void
  presets?: RangePreset[]
  placeholder?: string
  disabled?: boolean
  className?: string
  id?: string
  'aria-describedby'?: string
}

function sameRange(a: DateRange | undefined, b: DateRange) {
  return a?.from?.getTime() === b.from?.getTime() && a?.to?.getTime() === b.to?.getTime()
}

export function formatRange(range: DateRange | undefined) {
  if (!range?.from) return ''
  const { from, to } = range
  if (!to || from.getTime() === to.getTime()) return fmtDay.format(from)
  if (from.getFullYear() !== to.getFullYear()) return `${fmtDay.format(from)} – ${fmtDay.format(to)}`
  if (from.getMonth() === to.getMonth()) {
    // "Nov 22 – 28, 2026": built from parts so it follows the locale's month/day order.
    const parts = fmtDay.formatToParts(to)
    const day = parts.find((p) => p.type === 'day')?.value ?? String(to.getDate())
    return `${fmtShort.format(from)} – ${day}, ${to.getFullYear()}`
  }
  return `${fmtShort.format(from)} – ${fmtDay.format(to)}`
}

/**
 * Range picker: presets on the left (what ERP users reach for first),
 * two months on the right. Picks apply immediately; the panel stays open
 * until the range is complete.
 */
export function DateRangePicker({
  value,
  onValueChange,
  presets = DEFAULT_RANGE_PRESETS,
  placeholder = 'Pick a date range',
  disabled,
  className,
  ...rest
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const { invalid, ...aria } = useFieldControl({ id: rest.id, 'aria-describedby': rest['aria-describedby'] })
  const activePreset = presets.find((p) => sameRange(value, p.range()))

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <TriggerButton open={open} invalid={invalid} hasValue={Boolean(value?.from)} className={className} {...aria}>
          {value?.from ? formatRange(value) : placeholder}
        </TriggerButton>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content align="start" sideOffset={6} className={cn(PANEL, 'flex gap-3 p-2')}>
          <div className="flex w-36 shrink-0 flex-col gap-0.5 border-r border-outline-variant pr-2">
            <span className="type-label px-2.5 pb-1 pt-1.5 text-on-surface-muted">Presets</span>
            {presets.map((p) => {
              const on = activePreset?.label === p.label
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    onValueChange(p.range())
                    setOpen(false)
                  }}
                  className={cn(
                    'cursor-pointer rounded-xl px-2.5 py-1.5 text-left text-[12.5px] transition-colors duration-100',
                    on
                      ? 'bg-primary-container font-semibold text-on-primary-container inset-ring inset-ring-primary-container-edge'
                      : 'text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'
                  )}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
          <div className="p-1">
            <Calendar
              mode="range"
              numberOfMonths={2}
              selected={value}
              defaultMonth={value?.from ? new Date(value.from.getFullYear(), value.from.getMonth() - (value.to && value.to.getMonth() !== value.from.getMonth() ? 0 : 1), 1) : undefined}
              onSelect={(r) => {
                onValueChange(r)
                if (r?.from && r?.to && r.from.getTime() !== r.to.getTime()) setOpen(false)
              }}
              autoFocus
            />
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
