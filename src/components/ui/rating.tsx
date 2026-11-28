import * as React from 'react'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'

export interface RatingProps {
  value: number
  onValueChange?: (value: number) => void
  max?: number
  readOnly?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Allow clicking the active pip to clear back to 0. */
  clearable?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

const SIZES = { sm: 18, md: 24, lg: 30 } as const

/** Sharp 4-point faceted star silhouette + inner diamond core. */
const OUTER_STAR = 'M12 1.8 L15.2 8.8 L22.2 12 L15.2 15.2 L12 22.2 L8.8 15.2 L1.8 12 L8.8 8.8 Z'
const INNER_CORE = 'M12 7.6 L13.9 12 L12 16.4 L10.1 12 Z'

function SignalStarGlyph({
  fill,
  size,
  preview = false,
}: {
  fill: 'empty' | 'half' | 'full'
  size: number
  preview?: boolean
}) {
  const clipId = React.useId()
  const active = fill !== 'empty'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn(
        'block shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
        active ? 'rotate-0' : '-rotate-12'
      )}
    >
      {fill === 'half' && (
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
      )}

      {/* Tilted futuristic faceted frame */}
      <g transform="rotate(-8 12 12)">
        {/* Base translucent glass body */}
        <path
          d={OUTER_STAR}
          fill={fill === 'full' ? 'var(--primary-container)' : 'var(--surface-container-highest)'}
          fillOpacity={fill === 'full' ? (preview ? 0.9 : 1) : 0.45}
          stroke={fill === 'full' ? 'var(--primary-ink)' : 'var(--outline-variant)'}
          strokeWidth={fill === 'full' ? 1.4 : 1.2}
          strokeLinejoin="miter"
          strokeMiterlimit={4}
        />

        {/* Half-filled clipped translucent body + crisp edge */}
        {fill === 'half' && (
          <g clipPath={`url(#${clipId})`}>
            <path
              d={OUTER_STAR}
              fill="var(--primary-container)"
              stroke="var(--primary-ink)"
              strokeWidth={1.4}
              strokeLinejoin="miter"
              strokeMiterlimit={4}
            />
          </g>
        )}

        {/* Faceted internal cross-ridge hairlines for beveled HUD depth */}
        <path
          d="M12 2.6 L12 21.4 M2.6 12 L21.4 12"
          stroke={active ? 'var(--primary-ink)' : 'var(--outline-variant)'}
          strokeWidth={0.65}
          strokeOpacity={active ? 0.35 : 0.28}
        />

        {/* Luminous faceted diamond core when active */}
        {active && (
          <path
            d={INNER_CORE}
            clipPath={fill === 'half' ? `url(#${clipId})` : undefined}
            fill="var(--primary-ink)"
            fillOpacity={preview ? 0.65 : 0.92}
          />
        )}
      </g>
    </svg>
  )
}

/**
 * Keyboard-accessible Signal faceted star rating (`radiogroup` with
 * ArrowLeft/Right + hover preview). Uses tilted, sharp-edged translucent
 * geometric stars matching the Signal HUD language; supports fractional
 * values (e.g. `4.5`) in `readOnly` mode.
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
        className={cn('inline-flex items-center gap-1', className)}
      >
        {Array.from({ length: max }, (_, i) => {
          const star = i + 1
          const fill = value >= star ? 'full' : value >= star - 0.5 ? 'half' : 'empty'
          return <SignalStarGlyph key={star} fill={fill} size={px} />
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
      className={cn('inline-flex items-center gap-1', className)}
    >
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1
        const active = shown >= star
        const isPreview = hovered !== null && star > value && star <= hovered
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
            className="inline-flex cursor-pointer items-center justify-center rounded-lg p-0.5 transition-transform duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
          >
            <SignalStarGlyph fill={active ? 'full' : 'empty'} size={px} preview={isPreview} />
          </button>
        )
      })}
    </div>
  )
}
