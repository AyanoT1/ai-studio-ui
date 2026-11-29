import { startTransition, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

/**
 * Progressive, never-evicting catalog preloader:
 *
 *  - Visible in viewport on first commit → mounts synchronously in layout effect
 *    so first paint stays tiny and instantaneous.
 *  - Within 1200px of viewport on scroll → mounts immediately via transition
 *    (no fling-blocking, no blank skeletons while scrolling fast).
 *  - After a brief 180ms first-paint grace window → quietly trickles through
 *    all remaining unmounted cards in idle slices (`requestIdleCallback`) until
 *    the entire catalog is warm.
 *  - Never evicts mounted cards back to skeletons; CSS `content-visibility: auto`
 *    on `.catalog-card` skips off-screen paint/layout while preserving real heights.
 */

interface Registry {
  root: Element
  approach: IntersectionObserver
  entries: Map<Element, () => void>
}

const registries = new WeakMap<Element, Registry>()
const mountedIds = new Set<string>()

const idleQueue = new Set<() => void>()
let idleScheduled = false
let idleWarmupStarted = false
let idleWarmupTimer: number | null = null

const IDLE_GRACE_MS = 180

function runIdleSlice(deadline?: IdleDeadline) {
  idleScheduled = false
  if (idleQueue.size === 0) return

  // Mount one card per slice (or two if we have generous idle budget) so input
  // and scroll frames stay locked at 60/120 FPS while warming the catalog fast.
  let mounted = 0
  while (idleQueue.size > 0 && mounted < 2) {
    if (mounted > 0 && deadline && deadline.timeRemaining() < 12) break
    const next = idleQueue.values().next()
    if (next.done) break
    const fn = next.value
    idleQueue.delete(fn)
    fn()
    mounted += 1
  }

  if (idleQueue.size > 0) scheduleIdleDrain()
}

function scheduleIdleDrain() {
  if (idleScheduled || idleQueue.size === 0) return
  if (!idleWarmupStarted) {
    if (idleWarmupTimer === null && typeof window !== 'undefined') {
      idleWarmupTimer = window.setTimeout(() => {
        idleWarmupTimer = null
        idleWarmupStarted = true
        scheduleIdleDrain()
      }, IDLE_GRACE_MS)
    }
    return
  }
  idleScheduled = true
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(runIdleSlice, { timeout: 120 })
  } else {
    setTimeout(() => runIdleSlice(), 16)
  }
}

function registryFor(root: Element): Registry {
  let reg = registries.get(root)
  if (!reg) {
    const entries = new Map<Element, () => void>()
    const approach = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          if (!e.isIntersecting) continue
          const mount = entries.get(e.target)
          if (mount) {
            entries.delete(e.target)
            approach.unobserve(e.target)
            mount()
          }
        }
      },
      { root, rootMargin: '1200px 0px' }
    )
    reg = { root, approach, entries }
    registries.set(root, reg)
  }
  return reg
}

function isInViewport(root: Element, el: Element): boolean {
  const r = root.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return b.bottom >= r.top && b.top < r.bottom + 120
}

export function useViewportWindow(
  ref: RefObject<HTMLElement | null>,
  id: string,
  defaultMinHeight = 220
): { active: boolean; minHeight: number } {
  const [active, setActive] = useState(() => mountedIds.has(id))
  const activeRef = useRef(active)
  activeRef.current = active

  useLayoutEffect(() => {
    if (activeRef.current) return
    const el = ref.current
    const root = el?.closest('[data-deferred-root]')
    if (!el || !root || typeof IntersectionObserver === 'undefined') {
      mountedIds.add(id)
      activeRef.current = true
      setActive(true)
      return
    }
    if (isInViewport(root, el)) {
      mountedIds.add(id)
      activeRef.current = true
      setActive(true)
      return
    }

    const reg = registryFor(root)
    let queuedFn: (() => void) | null = null

    const mountNow = () => {
      if (queuedFn) {
        idleQueue.delete(queuedFn)
        queuedFn = null
      }
      reg.entries.delete(el)
      reg.approach.unobserve(el)
      if (activeRef.current) return
      mountedIds.add(id)
      activeRef.current = true
      startTransition(() => setActive(true))
    }

    queuedFn = mountNow
    reg.entries.set(el, mountNow)
    reg.approach.observe(el)
    idleQueue.add(queuedFn)
    scheduleIdleDrain()

    return () => {
      if (queuedFn) {
        idleQueue.delete(queuedFn)
        queuedFn = null
      }
      reg.entries.delete(el)
      reg.approach.unobserve(el)
    }
  }, [id, ref])

  return { active, minHeight: defaultMinHeight }
}

/** Backwards-compatible wrapper for progressive background mounting. */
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
