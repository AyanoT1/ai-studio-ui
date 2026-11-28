import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: string
}

interface PillRect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Material 3 Segmented Button Group with a GPU-gliding active pill indicator.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T | null
  onChange: (value: T) => void
  options: SegmentOption<T>[]
  className?: string
}) {
  const groupRef = React.useRef<HTMLDivElement | null>(null)
  const btnRefs = React.useRef<Map<T, HTMLButtonElement>>(new Map())
  const [pill, setPill] = React.useState<PillRect | null>(null)
  const animateRef = React.useRef(false)

  const measure = React.useCallback(() => {
    if (value === null) {
      setPill(null)
      return
    }
    const el = btnRefs.current.get(value)
    if (!el) {
      setPill(null)
      return
    }
    const next: PillRect = {
      x: el.offsetLeft,
      y: el.offsetTop,
      w: el.offsetWidth,
      h: el.offsetHeight,
    }
    setPill((prev) =>
      prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h
        ? prev
        : next
    )
  }, [value])

  React.useLayoutEffect(() => {
    measure()
    if (!animateRef.current) {
      const id = requestAnimationFrame(() => {
        animateRef.current = true
      })
      return () => cancelAnimationFrame(id)
    }
  }, [measure, options])

  React.useEffect(() => {
    const node = groupRef.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    return () => ro.disconnect()
  }, [measure])

  const activeIdx = options.findIndex((o) => o.value === value)

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      className={cn(
        'relative inline-flex max-w-full items-center overflow-x-auto rounded-full border border-outline-variant bg-surface-container p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className
      )}
    >
      {pill && (
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(${pill.x}px, ${pill.y}px, 0)`,
            width: pill.w,
            height: pill.h,
          }}
          className={cn(
            'pointer-events-none absolute left-0 top-0 z-0 rounded-full bg-primary-container inset-ring inset-ring-primary-container-edge',
            animateRef.current &&
              'transition-[transform,width,height] duration-220 ease-[cubic-bezier(0.2,0,0,1)]'
          )}
        />
      )}
      {options.map((opt, idx) => {
        const selected = opt.value === value
        return (
          <button
            key={opt.value}
            ref={(el) => {
              if (el) btnRefs.current.set(opt.value, el)
              else btnRefs.current.delete(opt.value)
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (activeIdx === -1 && idx === 0) ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault()
                const next = options[(idx + 1) % options.length]
                onChange(next.value)
                btnRefs.current.get(next.value)?.focus()
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault()
                const prev = options[(idx - 1 + options.length) % options.length]
                onChange(prev.value)
                btnRefs.current.get(prev.value)?.focus()
              }
            }}
            className={cn(
              'relative z-10 inline-flex h-(--btn-md) cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
              selected
                ? 'text-on-primary-container'
                : 'text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface'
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
