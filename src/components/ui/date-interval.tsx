import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import type { DateRange } from '@daypicker/react'
import { cn } from '@/lib/utils'
import { Badge } from './badge'
import { Button } from './button'
import { Calendar } from './calendar'
import { formatRange } from './date-picker'
import { Icon } from './icon'
import { useLocale } from './locale'
import { NumberInput } from './number-input'
import { SegmentedControl } from './segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'
import { Tooltip } from './tooltip'
import { MEDIA, useMediaQuery } from '@/lib/use-media-query'

/* -------------------------------------------------------------------------- */
/* Date math helpers                                                           */
/* -------------------------------------------------------------------------- */

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function addDays(d: Date, days: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + days)
  return x
}

function diffDaysInclusive(from: Date, to: Date): number {
  const ms = startOfDay(to).getTime() - startOfDay(from).getTime()
  return Math.max(1, Math.round(ms / 86_400_000) + 1)
}

function isWholeMonth(from: Date, to: Date): boolean {
  const f = startOfDay(from)
  const t = startOfDay(to)
  if (f.getDate() !== 1) return false
  const endOfMonth = new Date(f.getFullYear(), f.getMonth() + 1, 0)
  return t.getTime() === endOfMonth.getTime()
}

/** Shifts a date interval backward (-1) or forward (+1) by one full period. */
export function shiftInterval(range: DateRange, direction: -1 | 1): DateRange {
  if (!range.from) return range
  const from = startOfDay(range.from)
  const to = startOfDay(range.to ?? range.from)

  if (isWholeMonth(from, to)) {
    const nextFrom = new Date(from.getFullYear(), from.getMonth() + direction, 1)
    const nextTo = new Date(nextFrom.getFullYear(), nextFrom.getMonth() + 1, 0)
    return { from: nextFrom, to: nextTo }
  }

  const span = diffDaysInclusive(from, to)
  return {
    from: addDays(from, direction * span),
    to: addDays(to, direction * span),
  }
}

/** Returns the immediately preceding comparison interval of equal length. */
export function getPreviousInterval(range: DateRange | undefined): DateRange | undefined {
  if (!range?.from) return undefined
  return shiftInterval(range, -1)
}

export type IntervalWindow = '7d' | '30d' | '90d' | 'month' | 'custom'

export function buildIntervalWindow(window: Exclude<IntervalWindow, 'custom'>, anchor = new Date()): DateRange {
  const today = startOfDay(anchor)
  if (window === '7d') return { from: addDays(today, -6), to: today }
  if (window === '30d') return { from: addDays(today, -29), to: today }
  if (window === '90d') return { from: addDays(today, -89), to: today }
  return {
    from: new Date(today.getFullYear(), today.getMonth(), 1),
    to: new Date(today.getFullYear(), today.getMonth() + 1, 0),
  }
}

function detectWindow(range: DateRange | undefined): IntervalWindow {
  if (!range?.from) return 'custom'
  const from = startOfDay(range.from)
  const to = startOfDay(range.to ?? range.from)
  if (isWholeMonth(from, to)) return 'month'
  const days = diffDaysInclusive(from, to)
  if (days === 7) return '7d'
  if (days === 30) return '30d'
  if (days === 90) return '90d'
  return 'custom'
}

/* -------------------------------------------------------------------------- */
/* DateIntervalPicker — steppable dashboard interval (‹ range › + presets)     */
/* -------------------------------------------------------------------------- */

export interface DateIntervalPickerProps {
  value: DateRange
  onValueChange: (next: DateRange) => void
  /** Prevent stepping past today (default `true`). */
  disableFuture?: boolean
  /** Show quick window presets (`7D / 30D / 90D / Month`). Default `true`. */
  showPresets?: boolean
  /** Show computed comparison period below/beside the control. */
  showCompare?: boolean
  className?: string
}

/**
 * Dashboard interval-date control: quick window presets (with animated sliding
 * pill), `‹` / `›` period-shifting arrows, clickable range calendar popover,
 * and optional previous-period comparison readout.
 */
export function DateIntervalPicker({
  value,
  onValueChange,
  disableFuture = true,
  showPresets = true,
  showCompare = false,
  className,
}: DateIntervalPickerProps) {
  const [open, setOpen] = React.useState(false)
  const narrow = useMediaQuery(MEDIA.phone)
  const today = startOfDay(new Date())
  const activeWindow = detectWindow(value)

  const canStepForward = React.useMemo(() => {
    if (!disableFuture || !value.from) return true
    const to = startOfDay(value.to ?? value.from)
    return to.getTime() < today.getTime()
  }, [disableFuture, today, value.from, value.to])

  const spanDays = value.from ? diffDaysInclusive(value.from, value.to ?? value.from) : 0
  const compareRange = showCompare ? getPreviousInterval(value) : undefined

  const handleStep = (dir: -1 | 1) => {
    const shifted = shiftInterval(value, dir)
    if (dir === 1 && disableFuture && shifted.to && shifted.to.getTime() > today.getTime()) {
      // Clamp forward step cleanly to end on today while preserving span.
      const clampedTo = today
      onValueChange({ from: addDays(clampedTo, -(spanDays - 1)), to: clampedTo })
      return
    }
    onValueChange(shifted)
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        {/* Steppable interval pill: ‹  [calendar range]  › */}
        <div className="inline-flex h-(--control-h) items-center overflow-hidden rounded-full bg-surface-container-high ring-1 ring-outline-variant">
          <Tooltip content="Previous period">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => handleStep(-1)}
              className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ink"
            >
              <Icon name="chevron_left" size={18} />
            </button>
          </Tooltip>

          <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
            <PopoverPrimitive.Trigger asChild>
              <button
                type="button"
                aria-label="Choose custom date interval"
                className="inline-flex h-full cursor-pointer items-center gap-2 border-x border-outline-variant/70 px-3 text-[13px] font-medium tabular-nums text-on-surface transition-colors hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ink"
              >
                <Icon name="date_range" size={16} className="text-primary-ink" />
                <span className="whitespace-nowrap">{formatRange(value) || 'Pick interval'}</span>
                {spanDays > 0 && (
                  <span className="hidden rounded-full bg-surface-container px-1.5 py-0.5 font-mono text-[10.5px] text-on-surface-muted sm:inline">
                    {spanDays}d
                  </span>
                )}
              </button>
            </PopoverPrimitive.Trigger>
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Content
                align="start"
                sideOffset={6}
                collisionPadding={8}
                className="m3-pop z-50 rounded-2xl bg-surface-container-high p-3 text-on-surface shadow-xl ring-1 ring-outline-variant outline-none"
              >
                <Calendar
                  mode="range"
                  numberOfMonths={narrow ? 1 : 2}
                  selected={value}
                  defaultMonth={value.from}
                  disabled={disableFuture ? { after: today } : undefined}
                  onSelect={(next) => {
                    if (next) onValueChange(next)
                    if (next?.from && next?.to && next.from.getTime() !== next.to.getTime()) {
                      setOpen(false)
                    }
                  }}
                  autoFocus
                />
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>

          <Tooltip content="Next period">
            <button
              type="button"
              aria-label="Next period"
              disabled={!canStepForward}
              onClick={() => handleStep(1)}
              className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ink disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Icon name="chevron_right" size={18} />
            </button>
          </Tooltip>
        </div>

        {/* Animated quick window presets */}
        {showPresets && (
          <SegmentedControl<Exclude<IntervalWindow, 'custom'>>
            value={activeWindow === 'custom' ? null : activeWindow}
            onChange={(w) => onValueChange(buildIntervalWindow(w))}
            options={[
              { value: '7d', label: '7D' },
              { value: '30d', label: '30D' },
              { value: '90d', label: '90D' },
              { value: 'month', label: 'Month' },
            ]}
          />
        )}

        {canStepForward && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              onValueChange(
                buildIntervalWindow(activeWindow === 'custom' ? '7d' : activeWindow)
              )
            }
          >
            Latest
          </Button>
        )}
      </div>

      {showCompare && compareRange && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-muted">
          <Icon name="compare_arrows" size={14} />
          <span>
            Compared to previous period:{' '}
            <span className="font-mono text-on-surface-variant">{formatRange(compareRange)}</span>
          </span>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* RecurrenceInterval — recurring date cadence builder (every N days/wks/mos)  */
/* -------------------------------------------------------------------------- */

export type RecurrenceUnit = 'day' | 'week' | 'month'

export interface RecurrenceRule {
  every: number
  unit: RecurrenceUnit
  /** Weekday numbers (0 = Sun … 6 = Sat), used when `unit === 'week'`. */
  weekdays: number[]
}

const WEEKDAYS = [
  { id: 1, short: 'M', label: 'Monday' },
  { id: 2, short: 'T', label: 'Tuesday' },
  { id: 3, short: 'W', label: 'Wednesday' },
  { id: 4, short: 'T', label: 'Thursday' },
  { id: 5, short: 'F', label: 'Friday' },
  { id: 6, short: 'S', label: 'Saturday' },
  { id: 0, short: 'S', label: 'Sunday' },
]

export function getNextOccurrences(rule: RecurrenceRule, count = 3, from = new Date()): Date[] {
  const start = startOfDay(from)
  const every = Math.max(1, Math.round(rule.every || 1))
  const out: Date[] = []

  if (rule.unit === 'day') {
    for (let i = 1; i <= count; i += 1) out.push(addDays(start, i * every))
    return out
  }

  if (rule.unit === 'month') {
    for (let i = 1; i <= count; i += 1) {
      out.push(new Date(start.getFullYear(), start.getMonth() + i * every, start.getDate()))
    }
    return out
  }

  // Weekly cadence respecting chosen weekdays.
  const days = rule.weekdays.length > 0 ? new Set(rule.weekdays) : new Set([start.getDay()])
  let cursor = addDays(start, 1)
  let guard = 0
  while (out.length < count && guard < 400) {
    guard += 1
    const weekOffset = Math.floor((cursor.getTime() - start.getTime()) / (7 * 86_400_000))
    if (weekOffset % every === 0 && days.has(cursor.getDay())) {
      out.push(new Date(cursor))
    }
    cursor = addDays(cursor, 1)
  }
  return out
}

export function RecurrenceInterval({
  value,
  onValueChange,
  className,
}: {
  value: RecurrenceRule
  onValueChange: (next: RecurrenceRule) => void
  className?: string
}) {
  const { formatDate } = useLocale()
  const nextDates = React.useMemo(() => getNextOccurrences(value, 3), [value])

  const toggleDay = (dayId: number) => {
    const exists = value.weekdays.includes(dayId)
    const nextDays = exists
      ? value.weekdays.length > 1
        ? value.weekdays.filter((d) => d !== dayId)
        : value.weekdays
      : [...value.weekdays, dayId]
    onValueChange({ ...value, weekdays: nextDays })
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-medium text-on-surface-variant">Repeat every</span>
        <NumberInput
          value={value.every}
          onValueChange={(n) => onValueChange({ ...value, every: Math.max(1, n ?? 1) })}
          min={1}
          max={90}
          precision={0}
          aria-label="Interval count"
          className="w-32"
        />
        <Select
          value={value.unit}
          onValueChange={(u) => onValueChange({ ...value, unit: u as RecurrenceUnit })}
        >
          <SelectTrigger className="w-32" aria-label="Interval unit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">{value.every === 1 ? 'Day' : 'Days'}</SelectItem>
            <SelectItem value="week">{value.every === 1 ? 'Week' : 'Weeks'}</SelectItem>
            <SelectItem value="month">{value.every === 1 ? 'Month' : 'Months'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {value.unit === 'week' && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Repeat on weekdays">
          {WEEKDAYS.map((d) => {
            const active = value.weekdays.includes(d.id)
            return (
              <button
                key={d.id}
                type="button"
                aria-label={d.label}
                aria-pressed={active}
                onClick={() => toggleDay(d.id)}
                className={cn(
                  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full font-mono text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
                  active
                    ? 'scale-100 bg-control text-on-control'
                    : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'
                )}
              >
                {d.short}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-muted">
        <Icon name="event_repeat" size={14} className="text-primary-ink" />
        <span>Next runs:</span>
        {nextDates.map((d) => (
          <Badge key={d.getTime()} variant="surface" className="font-mono">
            {formatDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}
          </Badge>
        ))}
      </div>
    </div>
  )
}
