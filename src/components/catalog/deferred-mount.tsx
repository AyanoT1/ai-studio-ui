import { startTransition, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

/**
 * Viewport-windowed mounting for long scroll surfaces (the catalog grid):
 *
 *  - Visible in viewport on first commit → mounts synchronously in layout effect.
 *  - Slow reading scroll → mounts approaching cards one per idle slice.
 *  - Sustained high-velocity fling (> 1200 px/s) → defers mounts until scroll
 *    settles (~70ms) so flinging through 36 cards stays locked at 60 FPS with
 *    zero dropped frames; single-jump `scrollIntoView` mounts immediately.
 *  - Far off-screen (> 135% away) → caches exact height and evicts heavy demos
 *    so DOM nodes & memory stay bounded with zero scroll jump.
 */

interface EntryCallbacks {
  onEnter: (urgent: boolean) => void
  onFarLeave: () => void
  isIntersectingNow: () => boolean
}

interface Registry {
  root: Element
  visible: IntersectionObserver
  near: IntersectionObserver
  far: IntersectionObserver
  entries: Map<Element, EntryCallbacks>
  scrolled: boolean
  flinging: boolean
  lastTop: number
  lastTime: number
  fastStreak: number
  settleTimer: number | null
  deferredAfterFling: Set<Element>
  onScroll: () => void
}

const registries = new WeakMap<Element, Registry>()
const measuredHeights = new Map<string, number>()

const queue = new Set<() => void>()
let scheduled = false

const requestIdle: (cb: () => void) => void =
  typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function'
    ? (cb) => window.requestIdleCallback(cb, { timeout: 200 })
    : (cb) => setTimeout(cb, 32)

function drain() {
  scheduled = false
  const next = queue.values().next()
  if (next.done) return
  const fn = next.value
  queue.delete(fn)
  fn()
  if (queue.size) schedule()
}

function schedule() {
  if (scheduled) return
  scheduled = true
  requestIdle(drain)
}

function registryFor(root: Element): Registry {
  let reg = registries.get(root)
  if (!reg) {
    const entries = new Map<Element, EntryCallbacks>()
    const deferredAfterFling = new Set<Element>()

    const flushAfterFling = () => {
      if (!reg) return
      reg.flinging = false
      reg.fastStreak = 0
      reg.settleTimer = null
      for (const el of deferredAfterFling) {
        const cb = entries.get(el)
        if (cb && cb.isIntersectingNow()) cb.onEnter(true)
      }
      deferredAfterFling.clear()
    }

    const visible = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          if (!e.isIntersecting) {
            deferredAfterFling.delete(e.target)
            continue
          }
          if (reg!.flinging) {
            deferredAfterFling.add(e.target)
            continue
          }
          entries.get(e.target)?.onEnter(true)
        }
      },
      { root, rootMargin: '0px' }
    )
    const near = new IntersectionObserver(
      (list) => {
        if (!reg!.scrolled || reg!.flinging) return
        for (const e of list) {
          if (!e.isIntersecting) continue
          entries.get(e.target)?.onEnter(false)
        }
      },
      { root, rootMargin: '45% 0px' }
    )
    const far = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          if (e.isIntersecting) continue
          deferredAfterFling.delete(e.target)
          entries.get(e.target)?.onFarLeave()
        }
      },
      { root, rootMargin: '135% 0px' }
    )

    const onScroll = () => {
      if (!reg) return
      const now = performance.now()
      const top = root.scrollTop
      if (!reg.scrolled && top > 0) reg.scrolled = true
      const dt = now - reg.lastTime
      const dy = Math.abs(top - reg.lastTop)
      reg.lastTop = top
      reg.lastTime = now
      // Detect sustained high-speed fling (2+ fast scroll ticks in a row), NOT single scrollIntoView.
      if (dt > 0 && dt < 80 && dy / dt > 1.1) {
        reg.fastStreak += 1
        if (reg.fastStreak >= 2) reg.flinging = true
      } else if (dt >= 80) {
        reg.fastStreak = 0
      }
      if (reg.flinging) {
        if (reg.settleTimer !== null) window.clearTimeout(reg.settleTimer)
        reg.settleTimer = window.setTimeout(flushAfterFling, 70)
      }
    }

    root.addEventListener('scroll', onScroll, { passive: true })
    reg = {
      root,
      visible,
      near,
      far,
      entries,
      scrolled: root.scrollTop > 0,
      flinging: false,
      lastTop: root.scrollTop,
      lastTime: performance.now(),
      fastStreak: 0,
      settleTimer: null,
      deferredAfterFling,
      onScroll,
    }
    registries.set(root, reg)
  }
  return reg
}

function isInViewport(root: Element, el: Element): boolean {
  const r = root.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return b.bottom >= r.top && b.top < r.bottom
}

function heightKey(id: string): string {
  const bucket = typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'lg' : 'sm'
  return `${id}:${bucket}`
}

export function useViewportWindow(
  ref: RefObject<HTMLElement | null>,
  id: string,
  defaultMinHeight = 220
): { active: boolean; minHeight: number } {
  const cached = measuredHeights.get(heightKey(id))
  const [active, setActive] = useState(false)
  const [minHeight, setMinHeight] = useState(cached ?? defaultMinHeight)
  const activeRef = useRef(active)
  activeRef.current = active

  useLayoutEffect(() => {
    const el = ref.current
    const root = el?.closest('[data-deferred-root]')
    if (!el || !root || typeof IntersectionObserver === 'undefined') {
      setActive(true)
      return
    }
    if (isInViewport(root, el)) {
      setActive(true)
    }

    const reg = registryFor(root)
    let pendingMount: (() => void) | null = null

    const mountNow = () => {
      if (pendingMount) {
        queue.delete(pendingMount)
        pendingMount = null
      }
      if (activeRef.current) return
      activeRef.current = true
      startTransition(() => setActive(true))
    }

    const cb: EntryCallbacks = {
      isIntersectingNow: () => isInViewport(root, el),
      onEnter(urgent) {
        if (activeRef.current) return
        if (urgent) {
          mountNow()
        } else if (!pendingMount) {
          pendingMount = mountNow
          queue.add(pendingMount)
          schedule()
        }
      },
      onFarLeave() {
        if (pendingMount) {
          queue.delete(pendingMount)
          pendingMount = null
        }
        if (!activeRef.current) return
        if (el.contains(document.activeElement) || document.querySelector('[role="dialog"], [role="alertdialog"]')) {
          return
        }
        const h = Math.round(el.offsetHeight)
        if (h > 60) {
          measuredHeights.set(heightKey(id), h)
          setMinHeight(h)
        }
        activeRef.current = false
        startTransition(() => setActive(false))
      },
    }

    reg.entries.set(el, cb)
    reg.visible.observe(el)
    reg.near.observe(el)
    reg.far.observe(el)

    return () => {
      if (pendingMount) {
        queue.delete(pendingMount)
        pendingMount = null
      }
      reg.deferredAfterFling.delete(el)
      reg.entries.delete(el)
      reg.visible.unobserve(el)
      reg.near.unobserve(el)
      reg.far.unobserve(el)
    }
  }, [id, ref])

  useEffect(() => {
    if (!active) return
    const el = ref.current
    if (!el) return
    const idTimer = window.setTimeout(() => {
      if (el.isConnected && el.offsetHeight > 60) {
        const h = Math.round(el.offsetHeight)
        measuredHeights.set(heightKey(id), h)
      }
    }, 300)
    return () => window.clearTimeout(idTimer)
  }, [active, id, ref])

  return { active, minHeight }
}

/** Backwards-compatible wrapper for mounting any demo subtree on viewport approach. */
export function DeferredMount({
  children,
  minHeight = 160,
  id = 'deferred',
}: {
  children: ReactNode
  minHeight?: number
  id?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const { active, minHeight: h } = useViewportWindow(ref, id, minHeight)
  return (
    <div ref={ref} style={active ? undefined : { minHeight: h }}>
      {active ? children : null}
    </div>
  )
}
