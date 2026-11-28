import { cn } from '@/lib/utils'
import { Icon } from './icon'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: string
}

/**
 * Material 3 Segmented Button Group.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: SegmentOption<T>[]
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      className={cn(
        'inline-flex items-center overflow-hidden rounded-full border border-outline-variant bg-surface-container p-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex h-(--btn-md) cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-100',
              selected
                ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
            )}
          >
            {selected ? (
              <Icon name="check" size={15} />
            ) : opt.icon ? (
              <Icon name={opt.icon} size={15} />
            ) : null}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
