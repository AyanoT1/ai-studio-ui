import { startTransition, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Mount-on-approach for long scroll surfaces (the catalog grid).
 *
 * A `DeferredMount` renders a light placeholder until it approaches the
 * viewport of its scroll root (the nearest `[data-deferred-root]` ancestor),
 * then renders its children and stays mounted:
 *
 *  - Visible on the first commit → mounts synchronously in a layout effect,
 *    so the first paint never shows a placeholder.
 *  - Within ~2 viewports → queued, and mounted one at a time while the main
 *    thread is idle, ahead of the scroll.
 *  - Within ~½ viewport and still not mounted (fast fling) → mounted now.
 *
 * Mounts run as transitions: React renders them in interruptible slices and
 * keeps the placeholder (not a Suspense fallback) while a code-split demo
 * loads, so scrolling stays smooth.
 */

interface Registry {
  near: IntersectionObserver
  close: IntersectionObserver
  mounts: Map<Element, () => void>
}

const registries = new WeakMap<Element, Registry>()

/* Idle mount queue shared by every root: one mount per idle slice. */
const queue = new Set<() => void>()
let scheduled = false

const requestIdle: (cb: () => void) => void =
  typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function'
    ? (cb) => window.requestIdleCallback(cb, { timeout: 300 })
    : (cb) => setTimeout(cb, 50)

function drain() {
  scheduled = false
  const next = queue.values().next()
  if (next.done) return
  next.value()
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
    const mounts = new Map<Element, () => void>()
    const onEntries = (urgent: boolean) => (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const mount = mounts.get(entry.target)
        if (!mount) continue
        if (urgent) mount()
        else {
          queue.add(mount)
          schedule()
        }
      }
    }
    reg = {
      mounts,
      near: new IntersectionObserver(onEntries(false), { root, rootMargin: '200% 0px' }),
      close: new IntersectionObserver(onEntries(true), { root, rootMargin: '50% 0px' }),
    }
    registries.set(root, reg)
  }
  return reg
}

function isVisible(root: Element, el: Element) {
  const r = root.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return b.bottom >= r.top && b.top <= r.bottom
}

export function DeferredMount({ children, minHeight = 160 }: { children: ReactNode; minHeight?: number }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [mounted, setMounted] = useState(false)

  useLayoutEffect(() => {
    if (mounted) return
    const el = ref.current
    const root = el?.closest('[data-deferred-root]')
    if (!el || !root || typeof IntersectionObserver === 'undefined' || isVisible(root, el)) {
      setMounted(true)
      return
    }
    const reg = registryFor(root)
    const stop = () => {
      queue.delete(mount)
      reg.mounts.delete(el)
      reg.near.unobserve(el)
      reg.close.unobserve(el)
    }
    const mount = () => {
      stop()
      startTransition(() => setMounted(true))
    }
    reg.mounts.set(el, mount)
    reg.near.observe(el)
    reg.close.observe(el)
    return stop
  }, [mounted])

  return mounted ? children : <div ref={ref} style={{ minHeight }} />
}
