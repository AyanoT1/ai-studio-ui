import { cn } from '@/lib/utils'
import { Icon } from './icon'

export interface ToastItem {
  id: string
  title: string
  description?: string
  variant?: 'default' | 'success' | 'danger'
  actionLabel?: string
  onAction?: () => void
}

/**
 * Material 3 Snackbar / Toast viewport (slides up cleanly from bottom-right).
 */
export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(92vw,380px)] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'm3-toast pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-[13px] shadow-2xl ring-1 ring-outline-variant',
            toast.variant === 'success'
              ? 'bg-surface-container-highest text-on-surface'
              : toast.variant === 'danger'
                ? 'bg-danger-container text-on-danger-container'
                : 'bg-surface-container-highest text-on-surface'
          )}
        >
          <Icon
            name={
              toast.variant === 'success'
                ? 'check_circle'
                : toast.variant === 'danger'
                  ? 'error'
                  : 'info'
            }
            size={18}
            className={cn(
              toast.variant === 'success'
                ? 'text-tertiary'
                : toast.variant === 'danger'
                  ? 'text-danger'
                  : 'text-primary-ink'
            )}
          />
          <div className="min-w-0 flex-1">
            <div className="font-medium leading-snug">{toast.title}</div>
            {toast.description && (
              <div className="mt-0.5 text-xs text-on-surface-variant">{toast.description}</div>
            )}
          </div>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.()
                onDismiss(toast.id)
              }}
              className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium text-primary-ink transition-colors hover:bg-primary hover:text-on-primary"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
