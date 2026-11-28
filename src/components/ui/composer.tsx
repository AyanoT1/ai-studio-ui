import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button, type ButtonProps } from './button'
import { ChipGroup, type ChipVariant } from './chip'
import { Icon } from './icon'
import { Tooltip } from './tooltip'

/* -------------------------------------------------------------------------- */
/* Decoupled state/actions/meta contract                                       */
/*                                                                             */
/* Every compound piece reads this interface from Composer.Provider.           */
/* Where state lives (ephemeral useState, synced workspace state, server       */
/* store) is decided exclusively at the root provider — never via booleans     */
/* inside the UI primitives.                                                   */
/* -------------------------------------------------------------------------- */

export interface ComposerAttachment {
  id: string
  name: string
  icon?: string
  variant?: ChipVariant
}

export interface ComposerState {
  value: string
  attachments: ComposerAttachment[]
  submitting?: boolean
  disabled?: boolean
}

export interface ComposerActions {
  setValue: (value: string) => void
  submit: () => void
  stop?: () => void
  addAttachment?: (item: ComposerAttachment) => void
  removeAttachment?: (id: string) => void
  /** Inserts text at the caret, or wraps the active selection when `wrap` is passed. */
  insertText?: (snippet: string, wrap?: [string, string]) => void
}

export interface ComposerMeta {
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  /** Optional max character budget read by Composer.CharCount or custom actions. */
  charLimit?: number
}

export interface ComposerContextValue {
  state: ComposerState
  actions: ComposerActions
  meta: ComposerMeta
}

const ComposerContext = React.createContext<ComposerContextValue | null>(null)

export function useComposer(): ComposerContextValue {
  const ctx = React.useContext(ComposerContext)
  if (!ctx) {
    throw new Error('Composer primitives must be rendered inside <Composer.Provider>.')
  }
  return ctx
}

/**
 * Caret-aware helper that any provider (local or global/synced) can wire into
 * `actions.insertText` without duplicating selection math.
 */
export function createInsertText(
  getValue: () => string,
  setValue: (next: string) => void,
  inputRef: React.RefObject<HTMLTextAreaElement | null>
) {
  return (snippet: string, wrap?: [string, string]) => {
    const el = inputRef.current
    const current = getValue()
    if (!el) {
      setValue(wrap ? `${current}${wrap[0]}${snippet}${wrap[1]}` : `${current}${snippet}`)
      return
    }
    const start = el.selectionStart ?? current.length
    const end = el.selectionEnd ?? current.length
    const selected = current.slice(start, end)
    const inserted = wrap ? `${wrap[0]}${selected || snippet}${wrap[1]}` : snippet
    const next = current.slice(0, start) + inserted + current.slice(end)
    setValue(next)
    const caretStart = wrap && !selected ? start + wrap[0].length : start + inserted.length
    const caretEnd = wrap && !selected ? caretStart + snippet.length : caretStart
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(caretStart, caretEnd)
    })
  }
}

export interface UseLocalComposerOptions {
  initialValue?: string
  initialAttachments?: ComposerAttachment[]
  charLimit?: number
  disabled?: boolean
  onSubmit: (payload: { value: string; attachments: ComposerAttachment[] }) => void
  /** Clear value and attachments after submit (default: true). */
  resetOnSubmit?: boolean
}

/**
 * Ephemeral local state adapter for modals, inline editors, or prototypes.
 * Swap this out for a global/synced hook at `<Composer.Provider>` without
 * touching a single child component.
 */
export function useLocalComposer({
  initialValue = '',
  initialAttachments = [],
  charLimit,
  disabled = false,
  onSubmit,
  resetOnSubmit = true,
}: UseLocalComposerOptions): ComposerContextValue {
  const [value, setValue] = React.useState(initialValue)
  const [attachments, setAttachments] = React.useState<ComposerAttachment[]>(initialAttachments)
  const inputRef = React.useRef<HTMLTextAreaElement | null>(null)
  const valueRef = React.useRef(value)
  valueRef.current = value
  const attachmentsRef = React.useRef(attachments)
  attachmentsRef.current = attachments
  const onSubmitRef = React.useRef(onSubmit)
  onSubmitRef.current = onSubmit

  const actions = React.useMemo<ComposerActions>(() => {
    const insertText = createInsertText(() => valueRef.current, setValue, inputRef)
    return {
      setValue,
      insertText,
      addAttachment: (item) =>
        setAttachments((prev) => (prev.some((a) => a.id === item.id) ? prev : [...prev, item])),
      removeAttachment: (id) => setAttachments((prev) => prev.filter((a) => a.id !== id)),
      submit: () => {
        onSubmitRef.current({ value: valueRef.current, attachments: attachmentsRef.current })
        if (resetOnSubmit) {
          setValue('')
          setAttachments([])
        }
      },
    }
  }, [resetOnSubmit])

  const state = React.useMemo<ComposerState>(
    () => ({ value, attachments, disabled }),
    [value, attachments, disabled]
  )
  const meta = React.useMemo<ComposerMeta>(() => ({ inputRef, charLimit }), [charLimit])

  return React.useMemo(() => ({ state, actions, meta }), [state, actions, meta])
}

/* -------------------------------------------------------------------------- */
/* Provider                                                                    */
/* -------------------------------------------------------------------------- */

export interface ComposerProviderProps {
  state: ComposerState
  actions: ComposerActions
  meta: ComposerMeta
  children: React.ReactNode
}

/**
 * Root provider. Lift it higher in the tree whenever sibling UI outside
 * `<Composer.Frame>` (like a modal's Submit button or status footer) needs
 * composer state or actions.
 */
export function ComposerProvider({ state, actions, meta, children }: ComposerProviderProps) {
  const value = React.useMemo(() => ({ state, actions, meta }), [state, actions, meta])
  return <ComposerContext.Provider value={value}>{children}</ComposerContext.Provider>
}

/* -------------------------------------------------------------------------- */
/* DropZone — render it when attachments are supported, omit it otherwise      */
/* -------------------------------------------------------------------------- */

export interface ComposerDropZoneProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional custom handler for dropped files; defaults to calling `actions.addAttachment`. */
  onFilesDrop?: (files: File[]) => void
  overlayLabel?: string
}

function fileIcon(name: string): string {
  if (/\.(ts|tsx|js|jsx|py|rs|go|css|html)$/i.test(name)) return 'code'
  if (/\.json$/i.test(name)) return 'data_object'
  if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(name)) return 'image'
  return 'description'
}

export function ComposerDropZone({
  onFilesDrop,
  overlayLabel = 'Drop files to attach',
  className,
  children,
  ...props
}: ComposerDropZoneProps) {
  const { actions } = useComposer()
  const [dragging, setDragging] = React.useState(false)
  const depthRef = React.useRef(0)

  return (
    <div
      className={cn('relative', className)}
      onDragEnter={(e) => {
        e.preventDefault()
        depthRef.current += 1
        setDragging(true)
      }}
      onDragOver={(e) => {
        e.preventDefault()
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        depthRef.current = Math.max(0, depthRef.current - 1)
        if (depthRef.current === 0) setDragging(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        depthRef.current = 0
        setDragging(false)
        const files = Array.from(e.dataTransfer.files)
        if (files.length === 0) return
        if (onFilesDrop) {
          onFilesDrop(files)
          return
        }
        files.forEach((f) => {
          actions.addAttachment?.({
            id: `drop-${f.name}-${f.size}`,
            name: f.name,
            icon: fileIcon(f.name),
            variant: 'tonal',
          })
        })
      }}
      {...props}
    >
      {children}
      {dragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-3xl bg-primary-container/90 text-[13px] font-semibold text-on-primary-container ring-2 ring-dashed ring-primary-ink backdrop-blur-[1px]"
        >
          <Icon name="upload_file" size={18} />
          <span>{overlayLabel}</span>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Structural slots                                                            */
/* -------------------------------------------------------------------------- */

export function ComposerFrame({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-surface-container-high px-3.5 py-2.5 ring-1 ring-outline-variant transition-[box-shadow] duration-100 focus-within:ring-outline',
        className
      )}
      {...props}
    />
  )
}

export function ComposerHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/70 px-1 pb-2 text-xs text-on-surface-variant',
        className
      )}
      {...props}
    />
  )
}

export interface ComposerAttachmentsProps {
  label?: string
  max?: number
  className?: string
}

export function ComposerAttachments({
  label = 'Attachments',
  max = 4,
  className,
}: ComposerAttachmentsProps) {
  const { state, actions } = useComposer()
  return (
    <ChipGroup
      label={label}
      max={max}
      className={cn('mb-2 px-1', className)}
      items={state.attachments.map((att) => ({
        id: att.id,
        label: att.name,
        icon: att.icon ?? 'description',
        variant: att.variant ?? 'tonal',
      }))}
      onRemove={actions.removeAttachment}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Input                                                                       */
/* -------------------------------------------------------------------------- */

export interface ComposerInputProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> {
  /** Keyboard submit behavior. Default `'mod-enter'` (Ctrl/Cmd + Enter). */
  submitOn?: 'mod-enter' | 'enter' | 'none'
  /** Max auto-grow height in px (default 180). */
  maxHeight?: number
}

export function ComposerInput({
  submitOn = 'mod-enter',
  maxHeight = 180,
  rows = 1,
  className,
  onKeyDown,
  ...props
}: ComposerInputProps) {
  const { state, actions, meta } = useComposer()

  // Keep textarea height synced when value is cleared or updated externally (e.g. insertText).
  React.useLayoutEffect(() => {
    const el = meta.inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(maxHeight, el.scrollHeight)}px`
  }, [state.value, maxHeight, meta.inputRef])

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || state.disabled || state.submitting) return
    if (submitOn === 'mod-enter' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      if (state.value.trim() || state.attachments.length > 0) actions.submit()
    } else if (submitOn === 'enter' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (state.value.trim() || state.attachments.length > 0) actions.submit()
    }
  }

  return (
    <textarea
      ref={meta.inputRef}
      rows={rows}
      value={state.value}
      disabled={state.disabled}
      onChange={(e) => actions.setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      style={{ maxHeight }}
      className={cn(
        'block w-full resize-none bg-transparent px-1.5 py-1 text-[14px] leading-relaxed text-on-surface placeholder:text-on-surface-muted outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Footer & composable action primitives                                       */
/* -------------------------------------------------------------------------- */

export function ComposerFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('mt-1.5 flex flex-wrap items-center justify-between gap-2', className)}
      {...props}
    />
  )
}

export function ComposerActionsGroup({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-wrap items-center gap-1', className)} {...props} />
}

export interface ComposerActionProps extends Omit<ButtonProps, 'children'> {
  icon: string
  label: string
  active?: boolean
}

/**
 * Atomic toolbar action button. Compose distinct JSX actions directly instead
 * of maintaining a config array full of `{ isMenu, hidden, divider }` flags.
 */
export const ComposerAction = React.forwardRef<HTMLButtonElement, ComposerActionProps>(
  ({ icon, label, active, className, ...props }, ref) => (
    <Tooltip content={label}>
      <Button
        ref={ref}
        type="button"
        variant={active ? 'tonal' : 'ghost'}
        size="icon-sm"
        aria-label={label}
        aria-pressed={active}
        className={cn('text-on-surface-variant hover:text-on-surface', className)}
        {...props}
      >
        <Icon name={icon} size={18} />
      </Button>
    </Tooltip>
  )
)
ComposerAction.displayName = 'ComposerAction'

const FORMAT_PRESETS = {
  bold: { icon: 'format_bold', label: 'Bold (**text**)', snippet: 'bold', wrap: ['**', '**'] as [string, string] },
  italic: { icon: 'format_italic', label: 'Italic (*text*)', snippet: 'italic', wrap: ['*', '*'] as [string, string] },
  code: { icon: 'code', label: 'Inline code (`code`)', snippet: 'code', wrap: ['`', '`'] as [string, string] },
  mention: { icon: 'alternate_email', label: 'Mention someone', snippet: '@engineering ' },
  emoji: { icon: 'mood', label: 'Insert reaction', snippet: '✨ ' },
} as const

export type ComposerFormatKind = keyof typeof FORMAT_PRESETS

export function ComposerFormatAction({
  format,
  className,
}: {
  format: ComposerFormatKind
  className?: string
}) {
  const { state, actions } = useComposer()
  const preset = FORMAT_PRESETS[format]
  return (
    <ComposerAction
      icon={preset.icon}
      label={preset.label}
      disabled={state.disabled}
      className={className}
      onClick={() =>
        actions.insertText?.(preset.snippet, 'wrap' in preset ? preset.wrap : undefined)
      }
    />
  )
}

/**
 * Convenience bundle of the common formatting/insert actions shared across
 * Channel & Thread composers. Never takes mode booleans — if a composer needs
 * only a subset (like Edit Message), render individual `<Composer.FormatAction />`
 * primitives in JSX instead.
 */
export function ComposerCommonActions({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)}>
      <ComposerFormatAction format="bold" />
      <ComposerFormatAction format="code" />
      <ComposerFormatAction format="mention" />
      <ComposerFormatAction format="emoji" />
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Meta & Submit controls (work both inside Frame and outside when lifted)     */
/* -------------------------------------------------------------------------- */

export function ComposerCharCount({ className }: { className?: string }) {
  const { state, meta } = useComposer()
  const len = state.value.length
  const over = meta.charLimit !== undefined && len > meta.charLimit
  return (
    <span
      className={cn(
        'font-mono text-[11px] tabular-nums',
        over ? 'font-semibold text-danger' : 'text-on-surface-muted',
        className
      )}
    >
      {meta.charLimit !== undefined ? `${len}/${meta.charLimit}` : `${len} chars`}
    </span>
  )
}

export function ComposerShortcutHint({
  children = 'Ctrl + Enter',
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'hidden font-mono text-[11px] tabular-nums text-on-surface-muted sm:inline',
        className
      )}
    >
      {children}
    </span>
  )
}

export interface ComposerSubmitProps extends Omit<ButtonProps, 'onClick'> {
  /** Allow submitting with an empty textarea (e.g. forwarding a message with an optional note). */
  allowEmpty?: boolean
  stopLabel?: string
  icon?: string
}

export function ComposerSubmit({
  allowEmpty = false,
  stopLabel = 'Stop',
  icon = 'keyboard_return',
  children = 'Send',
  size = 'md',
  disabled,
  ...props
}: ComposerSubmitProps) {
  const { state, actions, meta } = useComposer()

  if (state.submitting && actions.stop) {
    return (
      <Button type="button" variant="danger" size={size} onClick={actions.stop} {...props}>
        <Icon name="stop" size={16} filled />
        <span>{stopLabel}</span>
      </Button>
    )
  }

  const overLimit = meta.charLimit !== undefined && state.value.length > meta.charLimit
  const isEmpty = !allowEmpty && !state.value.trim() && state.attachments.length === 0

  return (
    <Button
      type="button"
      variant="filled"
      size={size}
      disabled={disabled || state.disabled || isEmpty || overLimit}
      onClick={actions.submit}
      {...props}
    >
      <span>{children}</span>
      {icon && <Icon name={icon} size={16} />}
    </Button>
  )
}

export const Composer = {
  Provider: ComposerProvider,
  DropZone: ComposerDropZone,
  Frame: ComposerFrame,
  Header: ComposerHeader,
  Attachments: ComposerAttachments,
  Input: ComposerInput,
  Footer: ComposerFooter,
  Actions: ComposerActionsGroup,
  Action: ComposerAction,
  FormatAction: ComposerFormatAction,
  CommonActions: ComposerCommonActions,
  CharCount: ComposerCharCount,
  ShortcutHint: ComposerShortcutHint,
  Submit: ComposerSubmit,
}
