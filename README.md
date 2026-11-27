# AI Studio UI

A blazing-fast **Google AI Studio** workbench replica built with **React + Vite + Tailwind CSS v4 + Radix UI** (`shadcn/ui` ownership pattern) styled with a **pared-down Material 3 tonal design system** instead of default bordered shadcn styling.

**Live demo:** https://ayanot1.github.io/ai-studio-ui/

## Why it doesn't look like a generic `shadcn/ui` app

Default `shadcn/ui` inherits a Vercel/Linear aesthetic (`rounded-md`, `1px` borders around every widget, stark monochrome buttons, Lucide icons). This project keeps the same Radix UI accessibility primitives and source-owned `src/components/ui/` pattern, but tunes 5 layers to match Google AI Studio's Material 3 workbench:

1. **Tonal surface stepping (`src/index.css`):** Hierarchy comes from subtle background elevation (`#131314` → `#18191b` → `#1e1f20` → `#282a2c` in dark mode; `#f0f4f9` → `#ffffff` → `#e9eef6` in light mode) instead of heavy drop shadows or bordered boxes everywhere.
2. **Material 3 pill & soft-container geometry (`src/components/ui/button.tsx`, `dialog.tsx`):** Full `rounded-full` pills for actions, active nav items, and chips; generous `20px–28px` corners for the workbench sheet, prompt composer, and dialogs.
3. **Authentic M3 controls (`src/components/ui/switch.tsx`, `slider.tsx`):** 42px pill switch with animated checkmark thumb, 4px slider track with hover focus halo, and fast `100ms` transitions.
4. **Google-style typography & icons (`index.html`, `src/components/ui/icon.tsx`):** `DM Sans` + `JetBrains Mono` (`tabular-nums` for token meters & sliders) paired with **Material Symbols Outlined**.
5. **Zero-latency local state:** Every inspector slider, tool toggle, theme switch, and inline turn edit runs immediately client-side with zero network waterfalls.

## Component Catalog (`src/components/ui/`)

The app opens directly onto the interactive **UI Catalog** showcasing all **28 source-owned Radix / shadcn-pattern components** adapted to Google AI Studio's pared-down Material 3 tonal system (with live interactive demos, dark/light token swatches, and copyable JSX snippets):

- **Buttons & Actions:** `button.tsx`, `segmented-control.tsx`, `badge.tsx`, `icon.tsx`
- **Inputs & Forms:** `input.tsx`, `textarea.tsx`, `switch.tsx`, `checkbox.tsx`, `radio-group.tsx`, `slider.tsx`, `select.tsx`
- **Overlays & Motion:** `dialog.tsx` (animated Settings modal), `sheet.tsx` (left & right slide-over drawers), `popover.tsx`, `dropdown-menu.tsx`, `command.tsx` (`Ctrl + K` palette), `tooltip.tsx`
- **Feedback & Status:** `alert.tsx`, `toast.tsx` (M3 snackbar with Undo action), `progress.tsx` (determinate & indeterminate), `skeleton.tsx`
- **Data & Layout:** `tabs.tsx`, `accordion.tsx`, `card.tsx`, `table.tsx`, `avatar.tsx`, `breadcrumb.tsx`, `separator.tsx`

## Workbench Features

- **3-pane AI Studio Workbench:** Collapsible navigation rail, elevated center prompt canvas, collapsible **Run settings** inspector.
- **Interactive Prompt Playground:** Collapsible System Instructions, inline turn editing, rerun/regenerate, collapsible **Thinking process** accordion, attachment chips, live token counter, and `Ctrl/Cmd + Enter` to run.
- **Zero-setup streaming + optional Live Gemini API:** Works immediately with a realistic local token streamer, or paste your own Gemini API key in **Get API key** (stored only in browser `localStorage`) to stream live from `generativelanguage.googleapis.com`.
- **Dynamic Get Code dialog:** Auto-generates TypeScript (`@google/genai`), Python (`google-genai`), and `cURL` snippets synced with your live prompt and settings.
- **Additional views:** **Stream Realtime** (animated duplex audio simulator), **Build** (live split-pane HTML/CSS sandbox preview), and **My Library** (searchable prompt presets).
- **Dark & Light Material 3 themes.**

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
