import type { CatalogItem } from '@/components/catalog/tier1-items'
import { lazyNamed } from '@/lib/lazy'

/* Demo bodies are code-split and load as their card approaches the viewport. */
const demos = () => import('@/components/catalog/everyday-demos')
const NumberOtpLocaleDemo = lazyNamed(demos, 'NumberOtpLocaleDemo')
const ColorRatingCopyDemo = lazyNamed(demos, 'ColorRatingCopyDemo')
const StepperTimelineDemo = lazyNamed(demos, 'StepperTimelineDemo')
const TreeViewDemo = lazyNamed(demos, 'TreeViewDemo')
const BottomDrawerDemo = lazyNamed(demos, 'BottomDrawerDemo')
const DateIntervalDemo = lazyNamed(demos, 'DateIntervalDemo')
const TimeRangeDemo = lazyNamed(demos, 'TimeRangeDemo')
const AuthModalDemo = lazyNamed(demos, 'AuthModalDemo')


/* -------------------------------------------------------------------------- */
/* Exported catalog items                                                      */
/* -------------------------------------------------------------------------- */

export const EVERYDAY_ITEMS: CatalogItem[] = [
  {
    id: 'date-interval',
    title: 'Date Intervals, Trips & Recurrence',
    category: 'Inputs & Forms',
    keywords: 'date interval trip outbound inbound off-days pto range calendar period step compare recurrence schedule',
    file: 'ui/date-interval.tsx',
    description:
      '2-day inline calendar span selector (Outbound → Inbound trips or Off-days/PTO with live hover preview), steppable dashboard intervals (‹ range ›), and recurring cadence builder.',
    code: `<DateSpanCalendar value={trip} onValueChange={setTrip} startLabel="Outbound" endLabel="Inbound" disablePast />
<DateIntervalPicker value={interval} onValueChange={setInterval} showCompare />
<RecurrenceInterval value={rule} onValueChange={setRule} />`,
    wide: true,
    render: () => <DateIntervalDemo />,
  },
  {
    id: 'time-range',
    title: 'Single-Box Range Inputs (Time, Dates, Years, Days)',
    category: 'Inputs & Forms',
    keywords: 'time range hour hh mm selector shift schedule overnight weekday monday tuesday year 2024 2026 nov dec min max price box',
    file: 'ui/time-range.tsx',
    description:
      'One-box [start → end] selectors for any domain: HH:MM → HH:MM hours (overnight +1d), ordered discrete ranges (Nov 27 → Dec 04, 2024 → 2026, Mon → Tue with wrap), and freeform numeric bounds.',
    code: `<TimeRangeInput value={hours} onValueChange={setHours} />
<SelectRangeInput options={years} value={span} onValueChange={setSpan} />
<RangeInput from={min} to={max} onChange={setRange} prefix="$" />`,
    wide: true,
    render: () => <TimeRangeDemo />,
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

