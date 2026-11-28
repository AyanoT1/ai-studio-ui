import * as React from 'react'
import type { CatalogItem, CatalogItemContext } from '@/components/catalog/tier1-items'
import { Auth } from '@/components/ui/auth-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ColorPicker } from '@/components/ui/color-picker'
import { CopyButton, CopyField } from '@/components/ui/copy-button'
import {
  DateIntervalPicker,
  RecurrenceInterval,
  buildIntervalWindow,
  type RecurrenceRule,
} from '@/components/ui/date-interval'
import type { DateRange } from '@/components/ui/date-picker'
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

function NumberOtpLocaleDemo({ notify }: CatalogItemContext) {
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
            { value: 'ar', label: 'ar-SA (RTL)' },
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

function ColorRatingCopyDemo({ notify }: CatalogItemContext) {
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

function StepperTimelineDemo({ notify }: CatalogItemContext) {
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

function TreeViewDemo() {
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

function BottomDrawerDemo({ notify }: CatalogItemContext) {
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

function DateIntervalDemo() {
  const [interval, setInterval] = React.useState<DateRange>(() => buildIntervalWindow('7d'))
  const [rule, setRule] = React.useState<RecurrenceRule>({
    every: 1,
    unit: 'week',
    weekdays: [1, 3, 5],
  })

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="type-label text-on-surface-muted">Steppable dashboard interval (‹ range › + presets)</p>
        <DateIntervalPicker value={interval} onValueChange={setInterval} showCompare />
      </div>

      <Separator />

      <div className="space-y-1.5">
        <p className="type-label text-on-surface-muted">Recurring cadence interval</p>
        <RecurrenceInterval value={rule} onValueChange={setRule} />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 7. Auth Modal (SSO: Google, GitHub, Facebook + Email + 2FA)                 */
/* -------------------------------------------------------------------------- */

function AuthModalDemo({ notify }: CatalogItemContext) {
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

/* -------------------------------------------------------------------------- */
/* Exported catalog items                                                      */
/* -------------------------------------------------------------------------- */

export const EVERYDAY_ITEMS: CatalogItem[] = [
  {
    id: 'date-interval',
    title: 'Date Intervals & Recurrence',
    category: 'Inputs & Forms',
    keywords: 'date interval period step range compare recurrence schedule cron cadence repeat',
    file: 'ui/date-interval.tsx',
    description:
      'Steppable dashboard date intervals (‹ / › shift by full span, animated preset pills, custom calendar range, previous-period compare) plus a recurring cadence builder.',
    code: `<DateIntervalPicker value={interval} onValueChange={setInterval} showCompare />
<RecurrenceInterval value={rule} onValueChange={setRule} />`,
    wide: true,
    render: () => <DateIntervalDemo />,
  },
  {
    id: 'number-otp-locale',
    title: 'Number Input, OTP & Locale',
    category: 'Inputs & Forms',
    keywords: 'number input stepper currency locale intl rtl otp pin verification code',
    file: 'ui/number-input.tsx · ui/otp-input.tsx · ui/locale.tsx',
    description:
      'Locale-formatted numeric stepper (Shift+Arrow ×10, bounds, prefix/suffix), 6-digit OTP / masked PIN with full paste support, and a shared LocaleProvider with RTL.',
    code: `<LocaleProvider locale="en-US" currency="USD">
  <NumberInput value={budget} onValueChange={setBudget} prefix="$" step={50} />
</LocaleProvider>

<OtpInput value={code} onValueChange={setCode} length={6} separatorAfter={3} />`,
    wide: true,
    render: (ctx) => <NumberOtpLocaleDemo {...ctx} />,
  },
  {
    id: 'color-rating-copy',
    title: 'Color Picker, Rating & Copy',
    category: 'Inputs & Forms',
    keywords: 'color picker hex hsv swatches rating stars copy clipboard button field',
    file: 'ui/color-picker.tsx · ui/rating.tsx · ui/copy-button.tsx',
    description:
      '2D saturation/value color picker with hue slider & Signal swatches, keyboard-accessible star rating, and one-click clipboard copy controls.',
    code: `<ColorPicker value={hex} onValueChange={setHex} />
<Rating value={stars} onValueChange={setStars} />
<CopyField value="npx create-signal-app@latest" />`,
    render: (ctx) => <ColorRatingCopyDemo {...ctx} />,
  },
  {
    id: 'auth-modal',
    title: 'Auth Modal (SSO & 2FA)',
    category: 'Overlays & Modals',
    keywords: 'auth login register modal sso google github facebook oauth 2fa password strength',
    file: 'ui/auth-dialog.tsx',
    description:
      'Sign in & Register dialog with Google, GitHub, and Facebook SSO buttons, password reveal, live strength meter, and an integrated alphanumeric 2FA verification step.',
    code: `<Auth.Dialog
  defaultMode="login"
  trigger={<Button variant="filled">Sign in</Button>}
  onSuccess={({ provider, email }) => console.log(provider, email)}
/>`,
    render: (ctx) => <AuthModalDemo {...ctx} />,
  },
  {
    id: 'drawer',
    title: 'Bottom Drawer',
    category: 'Overlays & Modals',
    keywords: 'drawer bottom sheet mobile swipe dismiss gesture modal',
    file: 'ui/drawer.tsx',
    description:
      'Mobile-first bottom drawer on Radix Dialog with drag-handle swipe-down dismissal and safe-area-inset-bottom padding.',
    code: `<Drawer.Root>
  <Drawer.Trigger asChild><Button>Open</Button></Drawer.Trigger>
  <Drawer.Content>
    <Drawer.Header><Drawer.Title>Export</Drawer.Title></Drawer.Header>
    …
  </Drawer.Content>
</Drawer.Root>`,
    render: (ctx) => <BottomDrawerDemo {...ctx} />,
  },
  {
    id: 'stepper-timeline',
    title: 'Stepper & Timeline',
    category: 'Data & Layout',
    keywords: 'stepper wizard steps timeline activity audit log history',
    file: 'ui/stepper.tsx',
    description:
      'Compound Stepper ({ state, actions, meta } provider for multi-step flows) paired with chronological Timeline items for audit and deploy feeds.',
    code: `<Stepper.Root step={step} onStepChange={setStep} count={3}>
  <Stepper.List>
    <Stepper.Step index={0} title="Source" />
    <Stepper.Step index={1} title="Verify" />
    <Stepper.Step index={2} title="Deploy" />
  </Stepper.List>
  <Stepper.Content index={0}>…</Stepper.Content>
  <Stepper.Actions />
</Stepper.Root>`,
    wide: true,
    render: (ctx) => <StepperTimelineDemo {...ctx} />,
  },
  {
    id: 'tree-view',
    title: 'Tree View',
    category: 'Data & Layout',
    keywords: 'tree view hierarchy folder files keyboard aria outline',
    file: 'ui/tree-view.tsx',
    description:
      'WAI-ARIA keyboard-navigable TreeView (ArrowUp/Down move, Right expands, Left collapses/jumps to parent, Home/End).',
    code: `<TreeView
  label="Repository files"
  nodes={tree}
  defaultExpanded={['src']}
  selectedId={id}
  onSelect={(node) => setId(node.id)}
/>`,
    render: () => <TreeViewDemo />,
  },
]
