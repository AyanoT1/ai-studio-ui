# Protocol APDS

**All-Purpose Design System** — an ultra-fast React + Vite + Tailwind CSS v4 + Radix UI component system and reference workbench built on an Endfield-inspired graphite, ceramic, and high-voltage yellow palette.

**Live demo:** https://ayanot1.github.io/protocol-apds/

## Why it doesn't look like a generic `shadcn/ui` app

Default `shadcn/ui` inherits a Vercel/Linear aesthetic (`rounded-md`, `1px` borders around every widget, stark monochrome buttons, Lucide icons). This project keeps the same Radix UI accessibility primitives and source-owned `src/components/ui/` pattern, but tunes 6 layers to match Google AI Studio's Material 3 workbench:

1. **Tonal surface stepping with inverted palettes (`src/index.css`):** Hierarchy comes from subtle background elevation instead of heavy drop shadows or bordered boxes. Dark mode is warm graphite (`#0e0e0d` → `#151514` → `#1d1d1a` → `#272724`) with an industrial signal-yellow accent (`#f6d70c`); light mode inverts it to crisp white (`#eef1f6` → `#ffffff` → `#e3e9f3`) with a cobalt-blue accent (`#1f47e6`).
2. **Material 3 pill & soft-container geometry (`src/components/ui/button.tsx`, `dialog.tsx`):** Full `rounded-full` pills for actions, active nav items, and chips; slightly squarer `12px–16px` corners (via Tailwind radius tokens) for the workbench sheet, prompt composer, and dialogs.
3. **Authentic M3 controls (`src/components/ui/switch.tsx`, `slider.tsx`):** 42px pill switch with animated checkmark thumb, 4px slider track with hover focus halo, and fast `100ms` transitions.
4. **Type by intent (`src/index.css`, self-hosted via `@fontsource`):** `Manrope` for all UI/body text (calm over long sessions), `Archivo` Expanded 800 only for titles, KPI numbers and the wordmark (`type-display`), and `JetBrains Mono` for code, IDs and uppercase metadata labels (`type-label`). Icons are still Material Symbols.
5. **Motion-first navigation (`src/components/Sidebar.tsx`, `src/App.tsx`):** Sections with sub-pages (UI Catalog, My Library) slide the sidebar into a drill-down sub-menu with a back arrow; motion is opt-in and instant is the default — a view fades up and cascades its `.stagger` children only on its first visit per session; revisits, filter/category changes, search results and new chat turns render instantly. Respects `prefers-reduced-motion`.
6. **Zero-latency local state:** Every inspector slider, tool toggle, theme switch, and inline turn edit runs immediately client-side with zero network waterfalls.

## Protocol APDS palette & tokens

Built from an Endfield-inspired palette: `#F8F546` signal yellow, `#313739` graphite, `#657136` olive, `#A0AAA9` / `#7E807C` grays.

| Rule | Tokens / classes |
| --- | --- |
| Yellow is the primary in **both** modes: confirm = solid yellow + graphite text | `bg-primary`, `Button variant="filled"` |
| Cancel/dismiss is a neutral white plate | `Button variant="neutral"`, `--neutral-action` |
| Primary actions are solid `#F8F546`. Tonal fills (chips, badges, CTA, selected segments) stay translucent but strong: 62% on light; on dark a faint 12% fill + 1px solid yellow edge + bright yellow text, because any mid-alpha yellow over graphite reads as olive. On the graphite nav plate, badges are solid yellow. Never opacity-fade yellow; disabled states go grayscale | `bg-primary`, `bg-primary-container inset-ring inset-ring-primary-container-edge`, `disabled:grayscale` |
| Text, icons, focus rings and borders use ink: graphite on light, yellow on dark | `text-primary-ink`, `ring-primary-ink` |
| Checked controls and meters (switch, checkbox, radio, slider, progress) use the control pair: graphite + yellow mark on light (yellow on white fails 3:1 contrast), yellow + graphite mark on dark. Solid actions on a yellow-filled surface (info `Banner`) switch to the same pair, so a button never sits yellow-on-yellow | `bg-control`, `text-on-control` |
| Yellow budget: functional screens stay ≲0.3% bright-yellow pixels, like Endfield's in-game menus (0–0.2%); marketing-style pages may go higher (their site ≈4%). Informational badges are neutral; yellow marks primary actions, selection and the active item | — |
| Light green is the secondary/success accent. New or updated items get a target-style notify dot (yellow core, ink ring, transparent gap) that pulses three times on appear, then rests | `tertiary`, `<NotifyDot />` |
| Active navigation is a graphite plate with terrain lines and a yellow icon | `bg-nav-active`, `text-nav-active-icon` |
| Terrain contours: procedural, seamlessly tiling SVG (`scripts/generate-topo.mjs` → `src/assets/topo.svg`), masked so it follows the theme | `.topo`, `.topo-fade`, `.topo-inverse`, `--topo-size`, `--topo-origin` |
| Tri-color signal stripe (yellow / cyan / magenta) for header underlines, callout bars and category underlines — never on progress, which uses the control color like any bar | `.signal-stripe`, `.signal-stripe-v`, `.view-header`, `bg-signal-*` |
| Decorative HUD ornaments for blank space (dashed orbits, crosshairs, brackets, glyph rows, hazard stripes) | `<HudDecor variant="orbit" \| "rail" />` |

The sidebar theme switch is 4-way ({light, dark} × {signal, cobalt}). The cobalt (white + blue) accent is archived in `src/styles/archive/cobalt.css` and shown disabled until it's revived.

## Component Catalog (`src/components/ui/`)

The app opens directly onto the interactive **UI Catalog** showcasing all **28 source-owned Radix / shadcn-pattern components** adapted to Google AI Studio's pared-down Material 3 tonal system (with live interactive demos, dark/light token swatches, and copyable JSX snippets):

- **Buttons & Actions:** `button.tsx`, `segmented-control.tsx`, `badge.tsx`, `icon.tsx`
- **Inputs & Forms:** `input.tsx`, `textarea.tsx`, `switch.tsx`, `checkbox.tsx`, `radio-group.tsx`, `slider.tsx`, `select.tsx`
- **Overlays & Motion:** `dialog.tsx` (animated Settings modal), `sheet.tsx` (left & right slide-over drawers), `popover.tsx`, `dropdown-menu.tsx`, `command.tsx` (`Ctrl + K` palette), `tooltip.tsx`
- **Feedback & Status:** `alert.tsx`, `toast.tsx` (M3 snackbar with Undo action), `progress.tsx` (determinate & indeterminate), `skeleton.tsx`
- **Data & Layout:** `tabs.tsx`, `accordion.tsx`, `card.tsx`, `table.tsx`, `avatar.tsx`, `breadcrumb.tsx`, `separator.tsx`

### App-scale components (Tier 1)

Built on the same proven packages shadcn/ui uses, styled with Signal tokens:

| Component | Built on | What it covers |
| --- | --- | --- |
| `composer.tsx` | React Context + Radix patterns | Composable Teams/Slack/AI input bar (`Composer.Provider` with decoupled `{ state, actions, meta }`, `DropZone`, `Frame`, `Header`, `Attachments`, `Input`, `Footer`, `Actions`, `FormatAction`, `CommonActions`, `CharCount`, `Submit`) — zero boolean mode props; lift `Provider` for external modal footers |
| `file-upload.tsx` | React Context + Radix Slot + Field | Composable file upload (`FileUpload.Root`, `Dropzone`, `Trigger`, `CompactBar`, `StatusPill`, `Summary`, `Chips`, `List`, `Avatar`, `Errors`, `Clear`) covering dropzone + progress list, status-only selection indicator, compact form bar + collapsible chips, and avatar picker with partial-batch validation and auto blob-URL cleanup |
| `chip.tsx` | — | Animated `Chip` (all 6 badge tones), `usePresence` enter/exit list tracking, and collapsible `ChipGroup` (shows first `N`, collapses overflow into `+M`, cascades open, `<` collapses back) |
| `data-table.tsx` | TanStack Table v9 | Sort, global search, row selection (Shift-click ranges) + bulk-action bar, column resize without React re-renders (CSS-variable widths), start/end pinning (RTL-aware), column visibility, inline editing, density-aware rows, pagination, empty state |
| `chart.tsx` · `charts.tsx` | Apache ECharts (canvas, lazy-loaded) | `LineChart` (line/area/stacked), `BarChart` (grouped/stacked/horizontal), `DonutChart`, `Sparkline`, `KpiTile`, `ChartCard` (chart ⇄ table). Series ≥ 5k points switch to LTTB sampling + zoom, so 100k–500k points stay smooth |
| `combobox.tsx` | cmdk + Radix Popover | Searchable single/multi select with groups, descriptions, disabled options, chips |
| `date-picker.tsx` · `calendar.tsx` · `date-interval.tsx` · `time-range.tsx` | DayPicker v10 (`@daypicker/react`) | Single date, range with presets, 2-day trip/off-days calendar, steppable dashboard intervals (`‹ range ›`), recurring cadence, and single-box `HH:MM → HH:MM` / `min → max` range inputs |
| `field.tsx` | — | Label, required mark, helper text, error with icon; wires id/aria to any Signal control |
| `form.tsx` | react-hook-form 7 + zod 4 (`@hookform/resolvers`) | `FormField` = Controller + Field: label, description, required mark and schema errors wired automatically; invalid submit focuses the first invalid control (pickers forward refs) |
| `confirm-dialog.tsx` | Radix AlertDialog | Default and destructive confirms, Cancel focused first, async busy state |
| `auth-dialog.tsx` | Radix Dialog + Field + OtpInput | Composable Sign in / Register modal with Google, GitHub & Facebook SSO, password visibility toggle, live strength meter, and alphanumeric 2FA step |
| `drawer.tsx` | Radix Dialog | Mobile-first bottom drawer with grab handle, pointer swipe-down dismissal, and safe-area-inset padding |
| `stepper.tsx` | React Context | Compound `Stepper` (`Root`, `List`, `Step`, `Content`, `Actions`) + chronological `Timeline` (`Root`, `Item`) |
| `tree-view.tsx` | WAI-ARIA Tree | Keyboard-navigable hierarchy (`ArrowUp/Down/Left/Right`, `Home/End`), custom icons & metadata |
| `number-input.tsx` · `otp-input.tsx` · `locale.tsx` | `Intl` + Field | Locale-formatted numeric stepper (`Shift+Arrow ×10`), 6-digit OTP / masked PIN with full paste support, and shared `LocaleProvider` (currency, dates, RTL) |
| `color-picker.tsx` · `rating.tsx` · `copy-button.tsx` | Radix Popover + Field | 2D HSV/Hex color picker with Signal swatches, keyboard star rating, and one-click clipboard copy controls |
| `empty-state.tsx` · `pagination.tsx` | — | HUD-framed empty screens; fixed-width page window with rows-per-page |

### Everyday app components (Tier 2)

| Component | Built on | What it covers |
| --- | --- | --- |
| `context-menu.tsx` · `menu-styles.ts` | Radix Context Menu | Right-click / long-press menu with labels, shortcuts, submenus, checkbox & radio items, destructive rows; shares its surface and rows with `DropdownMenu` |
| `hover-card.tsx` | Radix Popover + hover state machine | Rich previews for mentions, links and record IDs; opens on whichever comes first, hover from a mouse or hovering stylus such as the S Pen (after a delay) or a press (click, tap, Enter), and a press pins it open. Touch is the press path of the same machine |
| `resizable.tsx` | react-resizable-panels v4 | `ResizablePanelGroup` / `ResizablePanel` / `ResizableHandle` (+ optional `ResizableGrip`): px or % bounds, collapsible and nested panels, keyboard resize, `useDefaultLayout` persistence |
| `tag-input.tsx` | `Chip` + `usePresence` + Field | Free-text tags: Enter / comma / Tab add, pasted lists split, Backspace twice removes the last, blur commits; `normalize`, `validate`, `max`, `onReject` |
| `inbox.tsx` | React Context + Popover | Notification inbox (`Inbox.Provider` with `{ state, actions, meta }`, `Popover`, `Trigger`, `UnreadBadge`, `Panel`, `Header`, `Filter`, `MarkAllRead`, `List`, `Item`, `Empty`, `Footer`); `useLocalInbox` for ephemeral state, any hook with the same shape for a server feed |
| `banner.tsx` | — | Page/app banner (`Banner.Root`, `Icon`, `Content`, `Actions`, `Dismiss`); render only the parts a message needs. Shares `STATUS_TONES` with `Alert` |
| `spinner.tsx` | — | Compositor-only busy glyph; `label` makes it a `role="status"` |

Bottom drawer, stepper/wizard, timeline, file upload, tree view and number input (also Tier 2) are listed above.

**Chart color rules** (validated with a colorblind-safety checker, not eyeballed): one series uses the control color; 2–5 series use `--chart-1…5` in Endfield's rarity order gold › blue › green › purple › coral, with neutral gray for "Other" (each hue near full saturation so charts match the rest of Signal's energy; worst adjacent colorblind ΔE ≥ 26.6 in both modes; dark steps sit deliberately above the usual lightness band so gold reads as gold, not ochre). Gold is a warm data gold, not Signal yellow, so a series never looks "selected". Gold, green and coral are indistinguishable for red-green colorblind readers, so blue and purple always sit between them, and donuts show at most four slices plus "Other". The yellow/cyan/magenta stripe is a brand mark and is never used for data. No dual axes; legends for ≥ 2 series; every chart offers a table view.

**Density:** the sidebar switch sets `data-density` on `<html>`; every control sizes from tokens (`--control-h`, `--btn-sm/md/lg`, `--tab-h`, `--nav-row-h`, `--menu-item-py`, `--row-h`, `--cell-px`). On touch screens (`pointer: coarse`) targets grow toward 44px and compact is ignored.

### Responsive shell

| Width | Devices | Layout |
| --- | --- | --- |
| < 640px | iPhone, Galaxy, Z Fold cover, Surface Duo | Top app bar + slide-in navigation drawer; edge-to-edge canvas; Run settings as a sheet; single-month range picker with preset chips |
| 640–1199px | iPad portrait, 4:3 / 5:4 landscape tablets, Z Fold open | Collapsed icon rail (expandable); Run settings as an overlay sheet |
| ≥ 1200px | 16:9 tablets, laptops, desktops | Full sidebar + docked Run settings |

Uses `100dvh` and safe-area insets; hover-only affordances (cell edit, column resize) stay visible on touch. Verified with no horizontal overflow on every section at 344–1280px widths.

## Workbench Features

- **3-pane AI Studio Workbench:** Collapsible navigation rail, elevated center prompt canvas, collapsible **Run settings** inspector.
- **Interactive Prompt Playground:** Collapsible System Instructions, inline turn editing, rerun/regenerate, collapsible **Thinking process** accordion, attachment chips, live token counter, and `Ctrl/Cmd + Enter` to run.
- **Zero-setup streaming + optional Live Gemini API:** Works immediately with a realistic local token streamer, or paste your own Gemini API key in **Get API key** (stored only in browser `localStorage`) to stream live from `generativelanguage.googleapis.com`.
- **Dynamic Get Code dialog:** Auto-generates TypeScript (`@google/genai`), Python (`google-genai`), and `cURL` snippets synced with your live prompt and settings.
- **Additional views:** **Stream Realtime** (animated duplex audio simulator), **Build** (live split-pane HTML/CSS sandbox preview), and **My Library** (searchable prompt presets).
- **Inverted Dark (graphite + yellow) & Light (white + blue) themes.**

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
