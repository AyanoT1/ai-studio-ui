import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

export const Tabs = TabsPrimitive.Root

interface PillRect {
  x: number
  y: number
  w: number
  h: number
}

export const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, forwardedRef) => {
  const localRef = React.useRef<HTMLDivElement | null>(null)
  const [pill, setPill] = React.useState<PillRect | null>(null)
  const animateRef = React.useRef(false)

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef]
  )

  const measure = React.useCallback(() => {
    const list = localRef.current
    if (!list) return
    const active = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
    if (!active) return
    const next: PillRect = {
      x: active.offsetLeft,
      y: active.offsetTop,
      w: active.offsetWidth,
      h: active.offsetHeight,
    }
    setPill((prev) =>
      prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h
        ? prev
        : next
    )
  }, [])

  React.useLayoutEffect(() => {
    measure()
    const list = localRef.current
    if (!list) return

    const rafId = requestAnimationFrame(() => {
      animateRef.current = true
    })

    const mo = new MutationObserver(measure)
    mo.observe(list, { subtree: true, attributes: true, attributeFilter: ['data-state'], childList: true })

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(list)

    return () => {
      cancelAnimationFrame(rafId)
      mo.disconnect()
      ro?.disconnect()
    }
  }, [measure])

  return (
    <TabsPrimitive.List
      ref={setRefs}
      className={cn(
        'relative inline-flex items-center gap-1 rounded-full bg-surface-container-high p-1 text-on-surface-variant',
        className
      )}
      {...props}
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
            'pointer-events-none absolute left-0 top-0 z-0 rounded-full bg-primary-container',
            animateRef.current &&
              'transition-[transform,width,height] duration-220 ease-[cubic-bezier(0.2,0,0,1)]'
          )}
        />
      )}
      {children}
    </TabsPrimitive.List>
  )
})
TabsList.displayName = 'TabsList'

export const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'relative z-10 inline-flex h-(--tab-h) cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
      'data-[state=active]:text-on-primary-container',
      'data-[state=inactive]:hover:text-on-surface',
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = 'TabsTrigger'

export const TabsContent = TabsPrimitive.Content
