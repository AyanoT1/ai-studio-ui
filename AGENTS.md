# Repository Engineering Guidelines

This repository is a standalone React + Vite + Tailwind CSS v4 + Radix UI design system (**Signal**) and reference workbench. Both humans and AI agents must follow the composition architecture below so components scale across complex product surfaces without prop explosions or rewrites.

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

## Commands & Checks

- Typecheck & production build: `npm run build` (`tsc -b && vite build`)
- Dev server: `npm run dev`
- Keep visual changes verified in both dark and light themes and across mobile (`393px`) and desktop (`1440px`) viewports with zero console/page errors and zero horizontal overflow.
