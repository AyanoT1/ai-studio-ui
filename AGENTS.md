# Repository Engineering Guidelines

This repository is a standalone React + Vite + Tailwind CSS v4 + Radix UI design system (**Protocol APDS** — *All-Purpose Design System*) and reference workbench. Both humans and AI agents must follow the composition architecture below so components scale across complex product surfaces without prop explosions or rewrites.

## Composition Is All You Need

When building or extending UI components (especially multi-variant surfaces like chat/Teams/Slack composers, forms, toolbars, modals, and cards):

1. **No boolean-prop explosions.**
   Never add boolean flags that switch which component subtree renders (`isEditing`, `isThread`, `isDmThread`, `isForwarding`, `hideFooter`, `disableDropZone`, `showCancel`). If a variation omits a piece, compose a distinct JSX tree that simply doesn't render that piece.
2. **Prefer JSX over config arrays.**
   Do not replace toolbars or footers with `actions={[{ id, icon, isMenu, divider, hiddenWhenEditing }]}` arrays. Create small, focused JSX primitives (like `<Composer.Action />` and `<Composer.FormatAction />`) sharing a common base button so any variation can escape to custom UI cleanly.
3. **Bundle common groups, never lock callers in.**
   When multiple variations share the same group of subcomponents, wrap them in a thin convenience component (e.g. `<Composer.CommonActions />`) that takes **zero mode booleans**. Variations that need a subset drop down to the atomic JSX primitives directly.
4. **Decouple state via a root `{ state, actions, meta }` Provider.**
   Compound components read a shared context contract (`state`, `actions`, `meta` — e.g. `inputRef` in `meta` instead of `useImperativeHandle`). Where state lives (ephemeral `useState`, `localStorage`, synced workspace/server store) is decided exclusively at `<X.Provider>`, so the exact same UI primitives work with any state backend.
5. **Lift providers for external UI.**
   When controls rendered *outside* a component's visual frame need its state or actions (e.g. a Forward modal's Submit button sitting below an unrelated message preview card), lift `<X.Provider>` above both siblings instead of syncing state upward via `useEffect`, callback props (`onFormStateChange`), or imperative refs.

### Reference Implementation
- Primitives:
  - `src/components/ui/composer.tsx` (`Composer.Provider`, `Composer.DropZone`, `Composer.Frame`, `Composer.Header`, `Composer.Attachments`, `Composer.Input`, `Composer.Footer`, `Composer.Actions`, `Composer.Action`, `Composer.FormatAction`, `Composer.CommonActions`, `Composer.CharCount`, `Composer.ShortcutHint`, `Composer.Submit`)
  - `src/components/ui/file-upload.tsx` (`FileUpload.Root`, `FileUpload.Dropzone`, `FileUpload.Trigger`, `FileUpload.CompactBar`, `FileUpload.StatusPill`, `FileUpload.Summary`, `FileUpload.Chips`, `FileUpload.List`, `FileUpload.Avatar`, `FileUpload.Errors`, `FileUpload.Clear`)
- Production usages:
  - Workbench prompt bar: `src/App.tsx` (synced workbench state + `DropZone` + `Attachments`)
  - Inline turn edit: `src/components/ChatTurn.tsx` (local state, no `DropZone`, no `Attachments`, custom `Cancel`/`Save`)
  - Interactive showcases: `src/components/catalog/composer-demo.tsx` (Channel, Thread reply, Edit message, Forward modal with lifted provider) and `src/components/catalog/file-upload-demo.tsx` (Dropzone + list, status-only indicator, compact bar + chips, avatar picker)

## Performance Budget (potato-PC first)

The app must stay fast on low-end desktops and phones. These rules keep it that way:

1. **First paint loads only first paint.** Views, dialogs and catalog demo bodies are code-split with `lazyNamed()` (`src/lib/lazy.tsx`). Off-screen views and dialogs are preloaded in idle time (`IDLE_PRELOADS` in `src/App.tsx`); lazy dialogs mount on first open (`useOpenedOnce`). Heavy libraries (ECharts, TanStack Table, DayPicker, react-hook-form + zod, cmdk) must never be imported from a module on the first-paint path.
2. **Catalog demos mount on approach.** Every catalog card body goes through `<DeferredMount>` (`src/components/catalog/deferred-mount.tsx`): visible cards mount synchronously, nearby cards mount one per idle slice as transitions. New demos live in a code-split `*-demos.tsx` module and are referenced from the item list with `lazyNamed`.
3. **Keystrokes re-render only what changed.** The workbench owns the composer draft, so chrome around it (`Sidebar`, `RunSettingsPanel` body, chat header, composer actions) is memoized and receives stable `useCallback` handlers. Values that change on every keystroke reach their one consumer through context (e.g. the token meter), not through props on a large subtree. Catalog demos own their state; shared demo values live in `CatalogDemoProvider` (state and actions are separate contexts).
4. **Animate on the compositor.** Continuous or ambient motion animates `transform`/`opacity` on whole elements, never SVG children (`HudDecor` spins separate `<svg>` layers).
5. **Icons are a self-hosted subset.** `src/assets/fonts/material-symbols-outlined.woff2` holds only the glyphs `src/` uses. After adding an icon name, run `npm run icons:subset`; `npm run icons:check` fails if a used icon is missing. A missing glyph renders as its ligature text.
6. **Measure, don't guess.** `npm run bench -- perf --dist base=<dist-a> --dist opt=<dist-b> --runs 5` runs the headless-Chromium/CDP suite (desktop 1440×900 and mobile 393×852, 1× and 4× CPU): RAM and DOM after load, after all views and after 5 view cycles (leaks); FPS, dropped frames, layout/style counts and React renders per interaction; load timings. `shots` + `compare` give a pixel diff across dark/light × desktop/mobile, and `bundle` reports payload, chunk sizes and first-load JS/CSS coverage.

## Commands & Checks

- Typecheck & production build: `npm run build` (`tsc -b && vite build`)
- Dev server: `npm run dev`
- Icon subset: `npm run icons:check` (and `npm run icons:subset` after adding an icon)
- Benchmarks: `npm run bench -- <perf|shots|compare|bundle|profile-typing> --dist label=dir …` (see `scripts/bench.mjs`)
- Keep visual changes verified in both dark and light themes and across mobile (`393px`) and desktop (`1440px`) viewports with zero console/page errors and zero horizontal overflow.
