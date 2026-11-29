import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import {
  MORPH_EASE,
  MORPH_MS,
  SIDEBAR_DELTA_W,
  SIDEBAR_EXPANDED_W,
  useSidebarMorphActions,
  useSidebarMorphState,
  type MorphParticipant,
  type SidebarMorphState,
} from '@/lib/sidebar-morph'

interface WorkspaceSnapshot {
  /** Current visual offset of the sheet's left edge relative to the collapsed 64px origin (0..168px). */
  edgeOffset: number
  headerLeftX: number | null
  visibleBlocks: Map<HTMLElement, DOMRect>
}

interface ReadPlan {
  fromShift: number
  toShift: number
  header: HTMLElement | null
  headerLeft: HTMLElement | null
  dxHeader: number
  blockDeltas: Array<{ el: HTMLElement; dx: number }>
}

interface WorkspaceSheetProps {
  isPhone: boolean
  isHybrid: boolean
  children: ReactNode
}

/**
 * Collects compact centered content containers (Chat, Library, Stream) to glide
 * horizontally via GPU `translate3d`. Skips very tall virtualized containers
 * (e.g. the 37-card Catalog) so Chromium never promotes/re-paints complex
 * `content-visibility: auto` cards or `.topo-fade` mask layers at t=0 / t=380ms.
 */
function collectCompactCenterTargets(main: HTMLElement): HTMLElement[] {
  const mainRect = main.getBoundingClientRect()
  const targets: HTMLElement[] = []

  main.querySelectorAll<HTMLElement>('[data-ws-center]').forEach((center) => {
    const r = center.getBoundingClientRect()
    if (r.height <= mainRect.height * 1.6) {
      targets.push(center)
    }
  })

  return targets
}

/**
 * Elevated workspace sheet (<main>) with a single-RenderPass GPU compositor morph.
 *
 * `<main>` NEVER transforms or allocates a fullscreen offscreen RenderPass FBO:
 *  - `<main>` stays stationary at [64px, R] during the 380ms morph (1 layout at t=0,
 *    zero per-frame layout/paint, pinned right edge + scrollbar + docked RunSettingsPanel).
 *  - A single lightweight 248px-wide GPU sliding curtain (`z-20`, below the `z-30` sidebar)
 *    with concave SVG corners glides across [64px, 232px] in 1 RenderPass.
 *  - On Expand, `.ws-band-pad` is toggled ONLY on the 2–4 direct `[data-ws-band]` elements
 *    (avoiding descendant style invalidation across 4,000 Catalog DOM nodes) so `<main>`
 *    commits its exact final inner width ONCE at t=0 without clipping left FLIP glides.
 *  - Header left title, `.view-header::after` tri-stripe, and visible centered blocks
 *    glide cleanly via WAAPI `translate3d`.
 */
export function WorkspaceSheet({ isPhone, isHybrid, children }: WorkspaceSheetProps) {
  const morph = useSidebarMorphState()
  const actions = useSidebarMorphActions()
  const activeMorph = isPhone ? null : morph

  const mainRef = useRef<HTMLElement | null>(null)
  const curtainRef = useRef<HTMLDivElement | null>(null)
  const snapshotRef = useRef<WorkspaceSnapshot | null>(null)
  const readPlanRef = useRef<ReadPlan | null>(null)
  const animsRef = useRef<Animation[]>([])
  const paddedBandsRef = useRef<HTMLElement[]>([])

  const clearBandPad = () => {
    for (const el of paddedBandsRef.current) el.classList.remove('ws-band-pad')
    paddedBandsRef.current = []
  }

  // Toggle `.ws-band-pad` directly on the 2–4 [data-ws-band] elements (zero descendant restyle on 37 cards).
  useLayoutEffect(() => {
    clearBandPad()
    if (activeMorph?.dir === 'expanding' && mainRef.current) {
      const bands = Array.from(mainRef.current.querySelectorAll<HTMLElement>('[data-ws-band]'))
      for (const el of bands) el.classList.add('ws-band-pad')
      paddedBandsRef.current = bands
    }
    return () => clearBandPad()
  }, [activeMorph])

  const readCurrentEdgeOffset = (): number | null => {
    const curtain = curtainRef.current
    if (curtain) {
      const left = curtain.getBoundingClientRect().left
      return Math.max(0, Math.min(SIDEBAR_DELTA_W, SIDEBAR_DELTA_W + left))
    }
    const main = mainRef.current
    if (!main) return null
    return main.getBoundingClientRect().left > 148 ? SIDEBAR_DELTA_W : 0
  }

  useEffect(() => {
    if (!actions || isPhone) return
    actions.registerEdgeOffsetReader(readCurrentEdgeOffset)
    return () => actions.registerEdgeOffsetReader(null)
  }, [actions, isPhone])

  useEffect(() => {
    if (!actions || isPhone) return
    const participant: MorphParticipant = {
      capture: () => {
        const main = mainRef.current
        if (!main) return
        const edgeOffset = readCurrentEdgeOffset() ?? 0
        const headerLeft = main.querySelector<HTMLElement>('.view-header > :first-child')
        const headerLeftX = headerLeft ? headerLeft.getBoundingClientRect().left : null

        const visibleBlocks = new Map<HTMLElement, DOMRect>()
        for (const el of collectCompactCenterTargets(main)) {
          visibleBlocks.set(el, el.getBoundingClientRect())
        }
        snapshotRef.current = { edgeOffset, headerLeftX, visibleBlocks }
      },
      read: (m: SidebarMorphState) => {
        const snap = snapshotRef.current
        snapshotRef.current = null
        const main = mainRef.current
        if (!main) {
          readPlanRef.current = null
          return
        }
        const toEdge = m.dir === 'collapsing' ? 0 : SIDEBAR_DELTA_W
        const fromEdge = snap
          ? snap.edgeOffset
          : m.dir === 'collapsing'
            ? SIDEBAR_DELTA_W
            : 0

        const header = main.querySelector<HTMLElement>('.view-header')
        const headerLeft = header?.firstElementChild as HTMLElement | null
        const dxHeader =
          header && headerLeft
            ? snap && snap.headerLeftX !== null
              ? snap.headerLeftX - headerLeft.getBoundingClientRect().left
              : fromEdge - toEdge
            : 0

        const blockDeltas: Array<{ el: HTMLElement; dx: number }> = []
        if (snap && snap.visibleBlocks.size > 0) {
          snap.visibleBlocks.forEach((first, el) => {
            if (!el.isConnected || typeof el.animate !== 'function') return
            const last = el.getBoundingClientRect()
            const dx = first.left + first.width / 2 - (last.left + last.width / 2)
            if (Math.abs(dx) >= 0.5) blockDeltas.push({ el, dx })
          })
        }

        readPlanRef.current = {
          fromShift: SIDEBAR_DELTA_W - fromEdge,
          toShift: SIDEBAR_DELTA_W - toEdge,
          header,
          headerLeft,
          dxHeader,
          blockDeltas,
        }
      },
      write: () => {
        const plan = readPlanRef.current
        readPlanRef.current = null
        const curtain = curtainRef.current
        if (!plan || !curtain || typeof curtain.animate !== 'function') return

        const opts: KeyframeAnimationOptions = {
          duration: MORPH_MS,
          easing: MORPH_EASE,
          fill: 'both',
        }
        const anims: Animation[] = []

        const curtainAnim = curtain.animate(
          [
            { transform: `translate3d(${-plan.fromShift}px, 0, 0)` },
            { transform: `translate3d(${-plan.toShift}px, 0, 0)` },
          ],
          opts
        )
        anims.push(curtainAnim)

        if (
          plan.header &&
          plan.headerLeft &&
          typeof plan.headerLeft.animate === 'function' &&
          Math.abs(plan.dxHeader) > 0.5
        ) {
          anims.push(
            plan.headerLeft.animate(
              [
                { transform: `translate3d(${plan.dxHeader}px, 0, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              opts
            )
          )
          try {
            anims.push(
              plan.header.animate(
                [
                  { transform: `translate3d(${plan.dxHeader}px, 0, 0)` },
                  { transform: 'translate3d(0, 0, 0)' },
                ],
                { ...opts, pseudoElement: '::after' }
              )
            )
          } catch {
            // Ignore if pseudoElement WAAPI is unsupported
          }
        }

        for (const { el, dx } of plan.blockDeltas) {
          anims.push(
            el.animate(
              [
                { transform: `translate3d(${dx}px, 0, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              opts
            )
          )
        }

        animsRef.current = anims
        return curtainAnim
      },
      cancel: () => {
        for (const a of animsRef.current) {
          try {
            a.cancel()
          } catch {
            // Ignore already-finished animation cleanup errors
          }
        }
        animsRef.current = []
      },
    }
    return actions.registerParticipant(participant)
  }, [actions, isPhone])

  const isHybridSlab = isHybrid && !isPhone

  return (
    <>
      <main
        ref={mainRef}
        className={cn(
          'hybrid-workspace relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface',
          !isHybrid && 'ring-1 ring-outline-variant',
          isPhone ? 'rounded-t-3xl pb-[env(safe-area-inset-bottom)]' : 'my-2 mr-2 rounded-3xl',
          activeMorph && 'ws-morph-main'
        )}
      >
        {children}
      </main>

      {/* Single-pass GPU sliding curtain with concave corners (rendered ONLY during 380ms morph). */}
      {activeMorph && !isPhone && (
        <div
          ref={curtainRef}
          aria-hidden="true"
          className="hybrid-dark pointer-events-none fixed inset-y-0 left-0 z-20 will-change-transform"
          style={{ width: SIDEBAR_EXPANDED_W + 16 }}
        >
          {/* Opaque rail backdrop covering [0, 64 + edge(t)] */}
          <div
            className="absolute inset-y-0 left-0 bg-surface-dim"
            style={{ width: SIDEBAR_EXPANDED_W }}
          />

          {isHybridSlab ? (
            <>
              <svg
                viewBox="0 0 10 10"
                className="absolute hidden md:block"
                style={{ left: SIDEBAR_EXPANDED_W, top: 4, width: 10, height: 10 }}
              >
                <path d="M 0 0 H 10 A 10 10 0 0 0 0 10 Z" fill="var(--surface-dim)" />
              </svg>
              <svg
                viewBox="0 0 10 10"
                className="absolute hidden scale-y-[-1] md:block"
                style={{ left: SIDEBAR_EXPANDED_W, bottom: 4, width: 10, height: 10 }}
              >
                <path d="M 0 0 H 10 A 10 10 0 0 0 0 10 Z" fill="var(--surface-dim)" />
              </svg>
              <svg
                viewBox="0 0 14 14"
                className="absolute md:hidden"
                style={{ left: SIDEBAR_EXPANDED_W, top: '0.5rem', width: '1rem', height: '1rem' }}
              >
                <path d="M 0 0 H 14 A 14 14 0 0 0 0 14 Z" fill="var(--surface-dim)" />
              </svg>
              <svg
                viewBox="0 0 14 14"
                className="absolute scale-y-[-1] md:hidden"
                style={{ left: SIDEBAR_EXPANDED_W, bottom: '0.5rem', width: '1rem', height: '1rem' }}
              >
                <path d="M 0 0 H 14 A 14 14 0 0 0 0 14 Z" fill="var(--surface-dim)" />
              </svg>
            </>
          ) : (
            <>
              <div
                className="absolute w-px bg-outline-variant"
                style={{
                  left: SIDEBAR_EXPANDED_W - 1,
                  top: 'calc(0.5rem + var(--radius-3xl))',
                  bottom: 'calc(0.5rem + var(--radius-3xl))',
                }}
              />
              <svg
                viewBox="0 0 15 15"
                className="absolute"
                style={{
                  left: SIDEBAR_EXPANDED_W - 1,
                  top: 'calc(0.5rem - 1px)',
                  width: 'calc(var(--radius-3xl) + 1px)',
                  height: 'calc(var(--radius-3xl) + 1px)',
                }}
              >
                <path d="M 0 0 H 15 V 1 A 14 14 0 0 0 1 15 H 0 Z" fill="var(--surface-dim)" />
                <path
                  d="M 0.5 15 A 14.5 14.5 0 0 1 15 0.5"
                  fill="none"
                  stroke="var(--outline-variant)"
                  strokeWidth="1"
                />
              </svg>
              <svg
                viewBox="0 0 15 15"
                className="absolute scale-y-[-1]"
                style={{
                  left: SIDEBAR_EXPANDED_W - 1,
                  bottom: 'calc(0.5rem - 1px)',
                  width: 'calc(var(--radius-3xl) + 1px)',
                  height: 'calc(var(--radius-3xl) + 1px)',
                }}
              >
                <path d="M 0 0 H 15 V 1 A 14 14 0 0 0 1 15 H 0 Z" fill="var(--surface-dim)" />
                <path
                  d="M 0.5 15 A 14.5 14.5 0 0 1 15 0.5"
                  fill="none"
                  stroke="var(--outline-variant)"
                  strokeWidth="1"
                />
              </svg>
            </>
          )}
        </div>
      )}
    </>
  )
}
