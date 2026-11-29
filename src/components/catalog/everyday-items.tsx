import type { CatalogItem } from '@/components/catalog/tier1-items'
import { lazyNamed } from '@/lib/lazy'

/* Each heavy everyday demo sits in its own chunk so viewing one never pulls unrelated libraries (like DayPicker). */
const DateIntervalDemo = lazyNamed(() => import('@/components/catalog/everyday-date-interval-demo'), 'DateIntervalDemo')
const TimeRangeDemo = lazyNamed(() => import('@/components/catalog/everyday-time-range-demo'), 'TimeRangeDemo')
const NumberOtpLocaleDemo = lazyNamed(() => import('@/components/catalog/everyday-number-otp-demo'), 'NumberOtpLocaleDemo')
const ColorRatingCopyDemo = lazyNamed(() => import('@/components/catalog/everyday-color-rating-demo'), 'ColorRatingCopyDemo')
const AuthModalDemo = lazyNamed(() => import('@/components/catalog/everyday-auth-demo'), 'AuthModalDemo')
const BottomDrawerDemo = lazyNamed(() => import('@/components/catalog/everyday-drawer-demo'), 'BottomDrawerDemo')
const layoutDemos = () => import('@/components/catalog/everyday-layout-demos')
const StepperTimelineDemo = lazyNamed(layoutDemos, 'StepperTimelineDemo')
const TreeViewDemo = lazyNamed(layoutDemos, 'TreeViewDemo')

export const EVERYDAY_ITEMS: CatalogItem[] = [
  {
    id: 'date-interval',
    title: 'Date Intervals, Trips & Recurrence',
    category: 'Inputs & Forms',
    keywords: 'date interval trip outbound inbound off-days pto range calendar period step compare recurrence schedule',
    file: 'ui/date-interval.tsx',
    description:
      '2-day inline calendar span selector (Outbound → Inbound trips or Off-days/PTO with live hover preview), steppable dashboard intervals (‹ range ›), and recurring cadence builder.',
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
    render: () => <TreeViewDemo />,
  },
]
