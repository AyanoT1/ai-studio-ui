import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Auth } from '@/components/ui/auth-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ColorPicker } from '@/components/ui/color-picker'
import { CopyButton, CopyField } from '@/components/ui/copy-button'
import {
  DateIntervalPicker,
  DateSpanCalendar,
  RecurrenceInterval,
  buildIntervalWindow,
  type RecurrenceRule,
} from '@/components/ui/date-interval'
import type { DateRange } from '@/components/ui/date-picker'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Drawer } from '@/components/ui/drawer'
import { Field } from '@/components/ui/field'
import { Icon } from '@/components/ui/icon'
import { LocaleProvider, useLocale, type TextDirection } from '@/components/ui/locale'
import { NumberInput } from '@/components/ui/number-input'
import { OtpInput } from '@/components/ui/otp-input'
import { Rating } from '@/components/ui/rating'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Separator } from '@/components/ui/separator'
import { Stepper, Timeline } from '@/components/ui/stepper'
import {
  RangeInput,
  SelectRangeInput,
  TimeRangeInput,
  type RangeOption,
  type SelectRangeValue,
  type TimeRangeValue,
} from '@/components/ui/time-range'
import { TreeView, type TreeNode } from '@/components/ui/tree-view'

/* -------------------------------------------------------------------------- */
/* 1. Number Input, OTP & Locale                                               */
/* -------------------------------------------------------------------------- */

const LOCALE_PRESETS = {
  us: { locale: 'en-US', currency: 'USD', dir: 'ltr' as TextDirection, prefix: '$', label: 'en-US' },
  cl: { locale: 'es-CL', currency: 'CLP', dir: 'ltr' as TextDirection, prefix: '$', label: 'es-CL' },
  jp: { locale: 'ja-JP', currency: 'JPY', dir: 'ltr' as TextDirection, prefix: '¥', label: 'ja-JP' },
  ar: { locale: 'ar-SA', currency: 'SAR', dir: 'rtl' as TextDirection, prefix: '﷼', label: 'ar-SA (RTL)' },
} as const

function LocaleReadout({ amount }: { amount: number | undefined }) {
  const { formatCurrency, formatDate, dir, locale } = useLocale()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container/70 px-3 py-2 text-xs">
      <span className="font-mono text-on-surface-muted">
        {locale} · dir={dir}
      </span>
      <span className="font-mono font-medium tabular-nums text-on-surface">
        {formatCurrency(amount ?? 0)} · {formatDate(new Date('2026-11-28T12:00:00Z'))}
      </span>
    </div>
  )
}

export function NumberOtpLocaleDemo({ notify }: CatalogItemContext) {
  const [presetKey, setPresetKey] = React.useState<keyof typeof LOCALE_PRESETS>('us')
  const [budget, setBudget] = React.useState<number | undefined>(2480.5)
  const [retries, setRetries] = React.useState<number | undefined>(3)
  const [alpha2fa, setAlpha2fa] = React.useState('EX6')
  const [pin, setPin] = React.useState('94')

  const preset = LOCALE_PRESETS[presetKey]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="type-label text-on-surface-muted">LocaleProvider & RTL</span>
        <SegmentedControl
          value={presetKey}
          onChange={setPresetKey}
          options={[
            { value: 'us', label: 'en-US' },
            { value: 'cl', label: 'es-CL' },
            { value: 'jp', label: 'ja-JP' },
            { value: 'ar', label: 'ar-SA' },
          ]}
        />
      </div>

      <LocaleProvider locale={preset.locale} currency={preset.currency} dir={preset.dir} applyDir className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Monthly budget" description="Blur to format · Shift+Arrow steps ×10.">
            <NumberInput
              value={budget}
              onValueChange={setBudget}
              prefix={preset.prefix}
              step={50}
              min={0}
              max={100_000}
              precision={preset.currency === 'USD' ? 2 : 0}
            />
          </Field>
          <Field label="Max retries" description="Clamped 0–10.">
            <NumberInput
              value={retries}
              onValueChange={setRetries}
              suffix="tries"
              min={0}
              max={10}
              step={1}
              precision={0}
            />
          </Field>
        </div>
        <LocaleReadout amount={budget} />
      </LocaleProvider>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Alphanumeric 2FA (single-input overlay)"
          description="Paste “EX6-P90” or “EX6P90” anywhere — never dumps into one box; Ctrl+A/C/V works."
        >
          <div className="flex flex-wrap items-center gap-2">
            <OtpInput
              value={alpha2fa}
              onValueChange={setAlpha2fa}
              groups={[3, 3]}
              mode="alphanumeric"
              onComplete={(code) => notify({ title: `2FA code verified: ${code}`, variant: 'success' })}
            />
            <Button type="button" variant="ghost" size="sm" onClick={() => setAlpha2fa('EX6P90')}>
              Paste EX6-P90
            </Button>
          </div>
        </Field>

        <Field label="Masked 4-digit PIN" description="Hidden dots with native Backspace & selection.">
          <OtpInput value={pin} onValueChange={setPin} length={4} mask />
        </Field>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Color Picker, Rating & Copy                                              */
/* -------------------------------------------------------------------------- */

export function ColorRatingCopyDemo({ notify }: CatalogItemContext) {
  const [color, setColor] = React.useState('#F8F546')
  const [rating, setRating] = React.useState(4)

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Accent color" description="Drag plane, move hue, or enter hex.">
          <ColorPicker value={color} onValueChange={setColor} />
        </Field>
        <div className="flex flex-col justify-between rounded-2xl bg-surface-container/60 p-3 ring-1 ring-outline-variant/60">
          <span className="type-label text-on-surface-muted">Live preview</span>
          <div className="mt-2 flex items-center gap-2.5">
            <span
              className="h-7 w-7 shrink-0 rounded-full ring-1 ring-outline-variant"
              style={{ backgroundColor: color }}
            />
            <span className="font-mono text-xs text-on-surface">{color}</span>
          </div>
        </div>
      </div>

      <Separator />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="type-label text-on-surface-muted">Interactive rating ({rating}/5)</p>
          <Rating value={rating} onValueChange={setRating} aria-label="Rate response quality" />
        </div>
        <div className="space-y-1">
          <p className="type-label text-on-surface-muted">Read-only (4.5)</p>
          <Rating value={4.5} readOnly size="sm" />
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="type-label text-on-surface-muted">Copy field & button</span>
          <CopyButton
            value="npm run build"
            label="Copy command"
            showLabel
            variant="surface"
            onCopied={(v) => notify({ title: `Copied “${v}”`, variant: 'default' })}
          />
        </div>
        <CopyField value="npx create-signal-app@latest --template workbench" />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Stepper & Timeline                                                       */
/* -------------------------------------------------------------------------- */

export function StepperTimelineDemo({ notify }: CatalogItemContext) {
  const [step, setStep] = React.useState(1)

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-3 lg:col-span-3">
        <p className="type-label text-on-surface-muted">Compound Stepper</p>
        <Stepper.Root step={step} onStepChange={setStep} count={3}>
          <Stepper.List>
            <Stepper.Step index={0} title="Source" description="Select repo" />
            <Stepper.Step index={1} title="Verify" description="Run checks" />
            <Stepper.Step index={2} title="Deploy" description="Ship live" />
          </Stepper.List>

          <Stepper.Content index={0}>
            <p className="text-[13px] font-medium text-on-surface">1. Connect repository</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              Branch <code className="font-mono text-on-surface">main</code> selected with Vite production target.
            </p>
          </Stepper.Content>
          <Stepper.Content index={1}>
            <p className="text-[13px] font-medium text-on-surface">2. Pre-flight verification</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              TypeScript strict check, dark/light visual smoke tests, and zero-overflow checks passed.
            </p>
          </Stepper.Content>
          <Stepper.Content index={2}>
            <p className="text-[13px] font-medium text-on-surface">3. Ready to deploy</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              Click Deploy to publish the static bundle to edge nodes.
            </p>
          </Stepper.Content>

          <Stepper.Actions
            finishLabel="Deploy"
            onFinish={() => notify({ title: 'Deployment queued for production', variant: 'success' })}
          />
        </Stepper.Root>
      </div>

      <div className="space-y-3 lg:col-span-2">
        <p className="type-label text-on-surface-muted">Activity Timeline</p>
        <Timeline.Root>
          <Timeline.Item
            icon="check"
            tone="success"
            title="Production build passed"
            timestamp="2m ago"
            description="52 primitives compiled cleanly in 7.4s."
          />
          <Timeline.Item
            icon="upload_file"
            tone="tonal"
            title="Added FileUpload & Composer"
            timestamp="18m ago"
            description="Compound { state, actions, meta } providers."
          />
          <Timeline.Item
            icon="schedule"
            tone="warning"
            title="Perf pass scheduled"
            timestamp="03:52"
            description="Isolated worktree benchmark run."
            last
          />
        </Timeline.Root>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Tree View                                                                */
/* -------------------------------------------------------------------------- */

const SAMPLE_TREE: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'ui',
        label: 'components/ui',
        meta: '52 files',
        children: [
          { id: 'composer', label: 'composer.tsx', icon: 'code', meta: '12 KB' },
          { id: 'file-upload', label: 'file-upload.tsx', icon: 'code', meta: '16 KB' },
          { id: 'chip', label: 'chip.tsx', icon: 'code', meta: '8 KB' },
          { id: 'data-table', label: 'data-table.tsx', icon: 'table_chart', meta: '21 KB' },
        ],
      },
      {
        id: 'data',
        label: 'data',
        children: [
          { id: 'theme', label: 'theme.ts', icon: 'palette', meta: '2 KB' },
          { id: 'nav', label: 'navigation.ts', icon: 'menu', meta: '1 KB' },
        ],
      },
    ],
  },
  { id: 'agents', label: 'AGENTS.md', icon: 'description', meta: '3 KB' },
]

export function TreeViewDemo() {
  const [selected, setSelected] = React.useState<TreeNode | null>({
    id: 'composer',
    label: 'composer.tsx',
  })

  return (
    <div className="space-y-3">
      <TreeView
        label="Repository files"
        nodes={SAMPLE_TREE}
        defaultExpanded={['src', 'ui']}
        selectedId={selected?.id}
        onSelect={setSelected}
      />
      <div className="flex items-center justify-between text-xs text-on-surface-muted">
        <span>Arrow keys navigate · Left/Right collapse & expand</span>
        {selected && <Badge variant="surface">{selected.label}</Badge>}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Bottom Drawer                                                            */
/* -------------------------------------------------------------------------- */

export function BottomDrawerDemo({ notify }: CatalogItemContext) {
  const [open, setOpen] = React.useState(false)
  const [exportFmt, setExportFmt] = React.useState<'csv' | 'json' | 'parquet'>('csv')

  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">
        Mobile-first bottom sheet with grab handle, pointer swipe-down dismissal, safe-area inset padding, and Radix Dialog focus trapping.
      </p>
      <Drawer.Root open={open} onOpenChange={setOpen}>
        <Drawer.Trigger asChild>
          <Button variant="surface">
            <Icon name="bottom_sheets" size={17} />
            Open bottom drawer
          </Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Export telemetry snapshot</Drawer.Title>
            <Drawer.Description>
              Swipe the handle downward or press Escape to dismiss.
            </Drawer.Description>
          </Drawer.Header>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="type-label block text-on-surface-muted">Format</span>
              <SegmentedControl
                value={exportFmt}
                onChange={setExportFmt}
                options={[
                  { value: 'csv', label: 'CSV' },
                  { value: 'json', label: 'JSON' },
                  { value: 'parquet', label: 'Parquet' },
                ]}
              />
            </div>
            <CopyField value={`curl -s https://api.signal.dev/v1/export?format=${exportFmt}`} />
          </div>

          <Drawer.Footer>
            <Drawer.Close asChild>
              <Button variant="neutral">Cancel</Button>
            </Drawer.Close>
            <Button
              variant="filled"
              onClick={() => {
                setOpen(false)
                notify({ title: `Exporting ${exportFmt.toUpperCase()} snapshot…`, variant: 'success' })
              }}
            >
              <Icon name="download" size={16} />
              Export {exportFmt.toUpperCase()}
            </Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 6. Date Intervals & Recurrence                                              */
/* -------------------------------------------------------------------------- */

export function DateIntervalDemo() {
  const [tripPreset, setTripPreset] = React.useState<'trip' | 'pto'>('trip')
  const [tripSpan, setTripSpan] = React.useState<DateRange | undefined>(() => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() + 3)
    const end = new Date(start)
    end.setDate(end.getDate() + 5)
    return { from: start, to: end }
  })
  const [interval, setInterval] = React.useState<DateRange>(() => buildIntervalWindow('7d'))
  const [rule, setRule] = React.useState<RecurrenceRule>({
    every: 1,
    unit: 'week',
    weekdays: [1, 3, 5],
  })

  return (
    <Tabs defaultValue="span" className="space-y-3.5">
      <TabsList className="flex-wrap rounded-2xl sm:rounded-full">
        <TabsTrigger value="span">Trip / Off-days (2-day)</TabsTrigger>
        <TabsTrigger value="dashboard">Dashboard interval</TabsTrigger>
        <TabsTrigger value="recurrence">Recurring cadence</TabsTrigger>
      </TabsList>

      <TabsContent value="span" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-on-surface-variant">
            Click Day 1 ({tripPreset === 'trip' ? 'Outbound' : 'First day off'}), hover to preview, click Day 2 ({tripPreset === 'trip' ? 'Inbound' : 'Last day off'}).
          </span>
          <SegmentedControl
            value={tripPreset}
            onChange={setTripPreset}
            options={[
              { value: 'trip', label: 'Trip' },
              { value: 'pto', label: 'Off-days' },
            ]}
          />
        </div>
        <DateSpanCalendar
          value={tripSpan}
          onValueChange={setTripSpan}
          startLabel={tripPreset === 'trip' ? 'Outbound' : 'First day off'}
          endLabel={tripPreset === 'trip' ? 'Inbound' : 'Last day off'}
          unit={tripPreset === 'trip' ? 'nights' : 'days'}
          disablePast
        />
      </TabsContent>

      <TabsContent value="dashboard">
        <DateIntervalPicker value={interval} onValueChange={setInterval} showCompare />
      </TabsContent>

      <TabsContent value="recurrence">
        <RecurrenceInterval value={rule} onValueChange={setRule} />
      </TabsContent>
    </Tabs>
  )
}

/* -------------------------------------------------------------------------- */
/* 8. Single-Box Time & Value Range (HH:MM → HH:MM & Min → Max)                */
/* -------------------------------------------------------------------------- */

const WEEKDAY_OPTIONS: RangeOption[] = [
  { value: 'mon', label: 'Monday', shortLabel: 'Mon' },
  { value: 'tue', label: 'Tuesday', shortLabel: 'Tue' },
  { value: 'wed', label: 'Wednesday', shortLabel: 'Wed' },
  { value: 'thu', label: 'Thursday', shortLabel: 'Thu' },
  { value: 'fri', label: 'Friday', shortLabel: 'Fri' },
  { value: 'sat', label: 'Saturday', shortLabel: 'Sat' },
  { value: 'sun', label: 'Sunday', shortLabel: 'Sun' },
]

const YEAR_OPTIONS: RangeOption[] = Array.from({ length: 9 }, (_, i) => {
  const y = String(2020 + i)
  return { value: y, label: y }
})

const SHORT_DATE_OPTIONS: RangeOption[] = [
  'Nov 25', 'Nov 26', 'Nov 27', 'Nov 28', 'Nov 29', 'Nov 30',
  'Dec 01', 'Dec 02', 'Dec 03', 'Dec 04', 'Dec 05', 'Dec 06',
].map((d) => ({ value: d.toLowerCase().replace(' ', '-'), label: d }))

export function TimeRangeDemo() {
  const [hours, setHours] = React.useState<TimeRangeValue>({ start: 9 * 60, end: 17 * 60 + 30 })
  const [shift, setShift] = React.useState<TimeRangeValue>({ start: 22 * 60, end: 6 * 60 })
  const [days, setDays] = React.useState<SelectRangeValue>({ start: 'mon', end: 'tue' })
  const [years, setYears] = React.useState<SelectRangeValue>({ start: '2024', end: '2026' })
  const [shortDates, setShortDates] = React.useState<SelectRangeValue>({ start: 'nov-27', end: 'dec-04' })
  const [price, setPrice] = React.useState({ from: '25', to: '180' })

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Business hours (HH:MM → HH:MM)" description="Type digits directly (e.g. 0930), ArrowUp/Down, or open menu.">
          <TimeRangeInput value={hours} onValueChange={setHours} allowOvernight={false} />
        </Field>

        <Field label="Night shift (overnight +1d)" description="End earlier than start rolls into next day cleanly.">
          <TimeRangeInput value={shift} onValueChange={setShift} allowOvernight />
        </Field>
      </div>

      <Separator />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Short date range (Nov 27 → Dec 04)" description="ArrowUp/Down steps either side or pick from the 2-column popover.">
          <SelectRangeInput
            options={SHORT_DATE_OPTIONS}
            value={shortDates}
            onValueChange={setShortDates}
            icon="date_range"
            formatSpan={(n) => `${n}d`}
          />
        </Field>

        <Field label="Year range (2024 → 2026)" description="Great for fiscal periods, cohorts, or filters.">
          <SelectRangeInput
            options={YEAR_OPTIONS}
            value={years}
            onValueChange={setYears}
            icon="calendar_today"
            formatSpan={(n) => `${n} yr${n === 1 ? '' : 's'}`}
          />
        </Field>

        <Field label="Weekday range (Mon → Tue)" description="Supports wrap-around too (e.g. Fri → Mon).">
          <SelectRangeInput
            options={WEEKDAY_OPTIONS}
            value={days}
            onValueChange={setDays}
            allowWrap
            icon="event"
            formatSpan={(n) => `${n}d`}
          />
        </Field>

        <Field label="Price filter (freeform RangeInput)" description="Same single-box min → max pattern for numeric bounds.">
          <RangeInput from={price.from} to={price.to} onChange={setPrice} prefix="$" fromPlaceholder="Min" toPlaceholder="Max" />
        </Field>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 7. Auth Modal (SSO: Google, GitHub, Facebook + Email + 2FA)                 */
/* -------------------------------------------------------------------------- */

export function AuthModalDemo({ notify }: CatalogItemContext) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">
        Polished Sign in / Register modal with Google, GitHub & Facebook SSO, password visibility toggle, live strength meter, and built-in alphanumeric 2FA verification step.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Auth.Dialog
          defaultMode="login"
          trigger={
            <Button variant="filled">
              <Icon name="login" size={16} />
              Sign in modal
            </Button>
          }
          onSuccess={({ provider, email, twoFactorCode }) =>
            notify({
              title:
                provider === 'email'
                  ? `Signed in as ${email}${twoFactorCode ? ` (2FA: ${twoFactorCode})` : ''}`
                  : `Signed in with ${provider.charAt(0).toUpperCase() + provider.slice(1)}`,
              variant: 'success',
            })
          }
        />

        <Auth.Dialog
          defaultMode="register"
          trigger={
            <Button variant="surface">
              <Icon name="person_add" size={16} />
              Register modal
            </Button>
          }
          onSuccess={({ provider, name, email }) =>
            notify({
              title:
                provider === 'email'
                  ? `Account created for ${name ?? email}`
                  : `Registered with ${provider.charAt(0).toUpperCase() + provider.slice(1)}`,
              variant: 'success',
            })
          }
        />
      </div>
    </div>
  )
}
