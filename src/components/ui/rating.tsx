import * as React from 'react'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'
import { Icon } from './icon'

export interface RatingProps {
  value: number
  onValueChange?: (value: number) => void
  max?: number
  readOnly?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Allow clicking the active star to clear back to 0. */
  clearable?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

const SIZES = { sm: 16, md: 20, lg: 26 } as const

/**
 * Keyboard-accessible star rating (`radiogroup` with ArrowLeft/Right + hover
 * preview). Supports fractional values (e.g. 4.5) in `readOnly` mode.
 */
export function Rating({
  value,
  onValueChange,
  max = 5,
  readOnly = false,
  size = 'md',
  clearable = true,
  className,
  ...fieldProps
}: RatingProps) {
  const { id, ...aria } = useFieldControl(fieldProps)
  const [hovered, setHovered] = React.useState<number | null>(null)
  const shown = hovered ?? value
  const px = SIZES[size]

  if (readOnly) {
    return (
      <div
        id={id}
        role="img"
        aria-label={aria['aria-label'] ?? `Rated ${value} out of ${max}`}
        className={cn('inline-flex items-center gap-0.5', className)}
      >
        {Array.from({ length: max }, (_, i) => {
          const star = i + 1
          const full = value >= star
          const half = !full && value >= star - 0.5
          return (
            <Icon
              key={star}
              name={half ? 'star_half' : 'star'}
              filled={full || half}
              size={px}
              className={full || half ? 'text-primary-ink' : 'text-outline-variant'}
            />
          )
        })}
      </div>
    )
  }

  const pick = (star: number) => {
    if (!onValueChange) return
    onValueChange(clearable && value === star ? 0 : star)
  }

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={aria['aria-label'] ?? 'Rating'}
      aria-describedby={aria['aria-describedby']}
      aria-invalid={aria['aria-invalid']}
      aria-required={aria['aria-required']}
      onMouseLeave={() => setHovered(null)}
      className={cn('inline-flex items-center gap-0.5', className)}
    >
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1
        const active = shown >= star
        const checked = Math.round(value) === star
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            tabIndex={checked || (value === 0 && star === 1) ? 0 : -1}
            onMouseEnter={() => setHovered(star)}
            onClick={() => pick(star)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault()
                onValueChange?.(Math.min(max, (value || 0) + 1))
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault()
                onValueChange?.(Math.max(clearable ? 0 : 1, (value || 1) - 1))
              }
            }}
            className="inline-flex cursor-pointer items-center justify-center rounded-full p-0.5 transition-transform duration-100 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
          >
            <Icon
              name="star"
              filled={active}
              size={px}
              className={cn('transition-colors duration-100', active ? 'text-primary-ink' : 'text-outline')}
            />
          </button>
        )
      })}
    </div>
  )
}
