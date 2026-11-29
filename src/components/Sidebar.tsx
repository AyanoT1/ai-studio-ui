import { Fragment, memo, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Tooltip } from '@/components/ui/tooltip'
import { HudRailDecor } from '@/components/HudRailDecor'
import {
  MORPH_EASE,
  MORPH_MS,
  SIDEBAR_DELTA_W,
  SIDEBAR_EXPANDED_W,
  useSidebarMorphActions,
  useSidebarMorphState,
  useSidebarToggle,
  type MorphParticipant,
  type SidebarMorphState,
} from '@/lib/sidebar-morph'
import type { NavSection } from '@/types/studio'
import { RECENT_PROMPTS, UI_COMPONENT_COUNT } from '@/data/navigation'
import { PROFILE } from '@/data/profile'
import {
  THEME_ICONS,
  THEME_LABELS,
  THEME_OPTIONS,
  nextThemeMode,
  type ThemeMode,
} from '@/data/theme'

export interface SidebarSubMenu {
  title: string
  items: Array<{ id: string; label: string; icon: string; count?: number }>
  activeId: string
  onSelect: (id: string) => void
}

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
  subMenus: Partial<Record<NavSection, SidebarSubMenu>>
  openMenu: NavSection | null
  onCloseMenu: () => void
  onNewPrompt: () => void
  onOpenApiKeys: () => void
  hasApiKey: boolean
  onOpenSettings: () => void
  theme: ThemeMode
  onSelectTheme: (mode: ThemeMode) => void
  /** Rendered inside the phone nav drawer: full height, close instead of collapse. */
  inDrawer?: boolean
}

const NAV_ITEMS: Array<{
  id: NavSection
  label: string
  icon: string
  badge?: string
  /** Unread/updated marker — yellow notify dot. */
  notify?: boolean
}> = [
  { id: 'catalog', label: 'UI Catalog', icon: 'widgets', badge: String(UI_COMPONENT_COUNT) },
  { id: 'chat', label: 'Chat', icon: 'chat_bubble_outline' },
  { id: 'stream', label: 'Stream', icon: 'graphic_eq', badge: 'Live' },
  { id: 'build', label: 'Build', icon: 'deployed_code' },
  { id: 'library', label: 'My Library', icon: 'folder_open', notify: true },
]

// Root font-size is 14px (1rem = 14px), so px-2.5 (0.625rem × 2) = 17.5px horizontal padding.
const RAIL_INNER_W = SIDEBAR_EXPANDED_W - 17.5 // 214.5px (exact expanded inner width)
const COLLAPSED_INNER_W = 64 - 17.5 // 46.5px (exact collapsed inner width)
const PILL_CUT_X = 23 // Midpoint of 46.5px collapsed circle
const CARD_BORDER_OUTSET = 1 // Matches Tailwind ring-1 (1px outside border-box)
const CARD_PLATE_W = RAIL_INNER_W + CARD_BORDER_OUTSET * 2 // 216.5px
const CARD_PLATE_H = 280 // Fixed constant > max deck height across all densities (zero layout mutation in useLayoutEffect)
const CARD_CUT = PILL_CUT_X + CARD_BORDER_OUTSET // 24px

const ROW_BASE =
  'relative flex h-(--nav-row-h) w-full shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full text-[13.5px] font-medium'
const ICON_SLOT = 'relative z-10 inline-flex h-full w-[44px] shrink-0 items-center justify-center'
const DECK_ICON_SLOT = 'inline-flex h-full w-[36px] shrink-0 items-center justify-center'
const ROW_IDLE = 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
/** Active rows: graphite plate (light) / raised graphite (dark) with terrain lines. */
const ROW_ACTIVE_PLATE = 'topo topo-inverse bg-nav-active [--topo-size:420px]'
const ROW_ACTIVE = `${ROW_ACTIVE_PLATE} text-on-nav-active`
const CTA_PLATE = 'bg-primary-container inset-ring inset-ring-primary-container-edge'

interface FlipSnapshot {
  rects: Map<string, DOMRect>
  cardHeight: number | null
  edgeOffset: number
}

/**
 * Non-overlapping 2-part GPU telescoping pill plate rendered ONLY during the 380ms morph.
 * Left half [0, 22px] stays pinned; right half [22px, 212px] glides via translate3d(-δ, 0, 0)
 * so semicircular caps, borders, inset-rings, and topo masks stay razor-sharp with zero reflow
 * and zero double-alpha seams.
 */
function TelescopingPillPlate({ plateClass }: { plateClass: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 z-0 block"
      style={{ width: RAIL_INNER_W }}
    >
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: PILL_CUT_X }}
      >
        <span
          className={cn('block h-full rounded-full', plateClass)}
          style={{ width: RAIL_INNER_W }}
        />
      </span>
      <span
        className="absolute inset-y-0 overflow-hidden"
        style={{ left: PILL_CUT_X, width: RAIL_INNER_W - PILL_CUT_X }}
      >
        <span
          data-pill-right
          className={cn('block h-full rounded-full will-change-transform', plateClass)}
          style={{ width: RAIL_INNER_W, marginLeft: -PILL_CUT_X }}
        />
      </span>
    </span>
  )
}

/** Slanted twin-bar brand mark. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M7 3h6.5L8.5 21H2z" />
      <path d="M15.5 3H22l-5 18h-6.5z" opacity="0.55" />
    </svg>
  )
}

interface SidebarReadPlan {
  fromEdge: number
  toEdge: number
  fromShift: number
  toShift: number
  firstCardH: number | null
  lastCardH: number | null
  flipEntries: Array<{ el: HTMLElement; first: DOMRect; last: DOMRect }>
  isCollapsed: boolean
}

/** Memoized: the workbench re-renders on every keystroke; the rail has nothing to update. */
export const Sidebar = memo(function Sidebar({
  collapsed,
  onToggleCollapse,
  activeSection,
  onSelectSection,
  subMenus,
  openMenu,
  onCloseMenu,
  onNewPrompt,
  onOpenApiKeys,
  hasApiKey,
  onOpenSettings,
  theme,
  onSelectTheme,
  inDrawer = false,
}: SidebarProps) {
  const morphState = useSidebarMorphState()
  const morphActions = useSidebarMorphActions()
  const morph = inDrawer ? null : morphState

  const asideRef = useRef<HTMLElement | null>(null)
  const upperClipRef = useRef<HTMLDivElement | null>(null)
  const upperCounterRef = useRef<HTMLDivElement | null>(null)
  const bottomCardRef = useRef<HTMLDivElement | null>(null)
  const cardBrRef = useRef<HTMLDivElement | null>(null)
  const cardTlRef = useRef<HTMLDivElement | null>(null)
  const cardTrRef = useRef<HTMLDivElement | null>(null)
  const deckClipRef = useRef<HTMLDivElement | null>(null)
  const deckCounterRef = useRef<HTMLDivElement | null>(null)
  const flipSnapshotRef = useRef<FlipSnapshot | null>(null)
  const readPlanRef = useRef<SidebarReadPlan | null>(null)
  const collapsedRef = useRef(collapsed)
  collapsedRef.current = collapsed
  const animsRef = useRef<Animation[]>([])

  // Keep a sub-menu mounted from initial render (inert & offscreen when closed) so
  // even the very first click glides an already-promoted GPU compositor layer.
  const lastMenuRef = useRef<NavSection | null>(
    openMenu ?? (Object.keys(subMenus)[0] as NavSection | undefined) ?? null
  )
  if (openMenu) lastMenuRef.current = openMenu
  const shownMenuId = lastMenuRef.current
  const shownMenu = shownMenuId ? subMenus[shownMenuId] : undefined
  const menuOpen = Boolean(openMenu && subMenus[openMenu])

  const morphing = Boolean(morph && !inDrawer)

  // Unified, interruptible GPU-compositor WAAPI slide for Main nav ⇄ Submenu nav.
  // Eliminates CSS transition-vs-keyframes collisions, staggered child layer churn,
  // and forced layout reads so open & close feel like one continuous physical glide.
  const mainNavRef = useRef<HTMLElement | null>(null)
  const subNavRef = useRef<HTMLElement | null>(null)
  // Nav lists scroll at rest. During the collapse/expand morph they must paint past the
  // rail (overflow visible), so their scroll offsets are captured and held as a margin.
  const navScrollRef = useRef<{ main: number; sub: number } | null>(null)
  // How far the held offset had to shrink to fit the new layout; glided out during the morph.
  const navShiftRef = useRef<{ main: number; sub: number } | null>(null)
  const prevMenuOpenRef = useRef<boolean>(menuOpen)
  const menuSlideRef = useRef<{
    dir: 'open' | 'close'
    mainFromX: number
    mainFromOp: number
    subFromX: number
    subFromOp: number
    mainAnim: Animation | null
    subAnim: Animation | null
  } | null>(null)

  useLayoutEffect(() => {
    const prevOpen = prevMenuOpenRef.current
    prevMenuOpenRef.current = menuOpen
    if (prevOpen === menuOpen) return

    const mainEl = mainNavRef.current
    const subEl = subNavRef.current
    const prev = menuSlideRef.current

    // Compute live interpolated start state directly from WAAPI progress (ZERO layout/style flush!).
    let mainStartX = prevOpen ? -32 : 0
    let mainStartOp = prevOpen ? 0 : 1
    let subStartX = prevOpen ? 0 : 100
    let subStartOp = prevOpen ? 1 : 0

    if (prev) {
      const pRaw =
        prev.subAnim?.effect?.getComputedTiming().progress ??
        prev.mainAnim?.effect?.getComputedTiming().progress
      const p = typeof pRaw === 'number' ? pRaw : 1
      const prevMainTargetX = prev.dir === 'open' ? -32 : 0
      const prevMainTargetOp = prev.dir === 'open' ? 0 : 1
      const prevSubTargetX = prev.dir === 'open' ? 0 : 100
      const prevSubTargetOp = prev.dir === 'open' ? 1 : 0
      mainStartX = prev.mainFromX + (prevMainTargetX - prev.mainFromX) * p
      mainStartOp = prev.mainFromOp + (prevMainTargetOp - prev.mainFromOp) * p
      subStartX = prev.subFromX + (prevSubTargetX - prev.subFromX) * p
      subStartOp = prev.subFromOp + (prevSubTargetOp - prev.subFromOp) * p
      try { prev.mainAnim?.cancel() } catch { /* ignore */ }
      try { prev.subAnim?.cancel() } catch { /* ignore */ }
      menuSlideRef.current = null
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const dir: 'open' | 'close' = menuOpen ? 'open' : 'close'
    const mainEndX = menuOpen ? -32 : 0
    const mainEndOp = menuOpen ? 0 : 1
    const subEndX = menuOpen ? 0 : 100
    const subEndOp = menuOpen ? 1 : 0

    const opts: KeyframeAnimationOptions = {
      duration: 320,
      easing: MORPH_EASE,
      fill: 'both',
    }

    const mainAnim =
      mainEl && typeof mainEl.animate === 'function'
        ? mainEl.animate(
            [
              { transform: `translate3d(${mainStartX}%, 0, 0)`, opacity: mainStartOp },
              { transform: `translate3d(${mainEndX}%, 0, 0)`, opacity: mainEndOp },
            ],
            opts
          )
        : null

    const subAnim =
      subEl && typeof subEl.animate === 'function'
        ? subEl.animate(
            [
              { transform: `translate3d(${subStartX}%, 0, 0)`, opacity: subStartOp },
              { transform: `translate3d(${subEndX}%, 0, 0)`, opacity: subEndOp },
            ],
            opts
          )
        : null

    const record = {
      dir,
      mainFromX: mainStartX,
      mainFromOp: mainStartOp,
      subFromX: subStartX,
      subFromOp: subStartOp,
      mainAnim,
      subAnim,
    }
    menuSlideRef.current = record

    const primary = subAnim ?? mainAnim
    if (primary) {
      primary.onfinish = () => {
        if (menuSlideRef.current !== record) return
        menuSlideRef.current = null
        try { mainAnim?.cancel() } catch { /* ignore */ }
        try { subAnim?.cancel() } catch { /* ignore */ }
      }
    }
  }, [menuOpen])

  useEffect(
    () => () => {
      const cur = menuSlideRef.current
      if (!cur) return
      try { cur.mainAnim?.cancel() } catch { /* ignore */ }
      try { cur.subAnim?.cancel() } catch { /* ignore */ }
      menuSlideRef.current = null
    },
    []
  )

  // Vertical WAAPI FLIP for the active category pill inside the submenu (My Library / UI Catalog):
  // captures the previous top right inside the click handler so opening/closing the submenu
  // NEVER triggers a forced layout flush.
  const pendingSubFlipRef = useRef<{ menuId: NavSection | null; fromActiveId: string; top: number } | null>(null)

  const captureSubActiveTop = () => {
    const nav = subNavRef.current
    if (!nav || !shownMenu || morphing) return
    const activePlate = nav.querySelector<HTMLElement>('[data-submenu-active-plate]')
    if (!activePlate) return
    const top = activePlate.getBoundingClientRect().top - nav.getBoundingClientRect().top
    pendingSubFlipRef.current = { menuId: shownMenuId, fromActiveId: shownMenu.activeId, top }
  }

  useLayoutEffect(() => {
    const pending = pendingSubFlipRef.current
    pendingSubFlipRef.current = null
    const nav = subNavRef.current
    if (
      !pending ||
      !nav ||
      !menuOpen ||
      !shownMenu ||
      morphing ||
      pending.menuId !== shownMenuId ||
      pending.fromActiveId === shownMenu.activeId
    ) {
      return
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    const activePlate = nav.querySelector<HTMLElement>('[data-submenu-active-plate]')
    if (!activePlate || typeof activePlate.animate !== 'function') return
    const top = activePlate.getBoundingClientRect().top - nav.getBoundingClientRect().top
    const dy = pending.top - top
    if (Math.abs(dy) >= 1) {
      activePlate.animate(
        [
          { transform: `translate3d(0, ${dy}px, 0)` },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        { duration: 240, easing: MORPH_EASE }
      )
    }
  }, [menuOpen, morphing, shownMenu, shownMenuId])

  // Track expand/collapse direction so bloom-in only plays on user toggle, never on initial paint.
  const prevCollapsedRef = useRef(collapsed)
  const justExpanded = prevCollapsedRef.current && !collapsed
  prevCollapsedRef.current = collapsed
  const bloom = justExpanded ? 'sidebar-bloom-in' : undefined

  // Register coordinated capture/read/write/cancel hooks with SidebarMorphProvider so
  // Sidebar and WorkspaceSheet batch ALL reads before ALL writes (1 single layout flush at t=0!).
  useEffect(() => {
    if (!morphActions || inDrawer) return
    const participant: MorphParticipant = {
      capture: () => {
        navScrollRef.current = {
          main: mainNavRef.current?.scrollTop ?? 0,
          sub: subNavRef.current?.scrollTop ?? 0,
        }
        const aside = asideRef.current
        if (!aside) return
        const rects = new Map<string, DOMRect>()
        aside.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
          const id = el.dataset.flip
          if (id) rects.set(id, el.getBoundingClientRect())
        })

        let cardHeight: number | null = null
        const card = bottomCardRef.current
        if (card) {
          const cardRect = card.getBoundingClientRect()
          const tl = cardTlRef.current
          if (tl) {
            const liveTop = tl.getBoundingClientRect().top + CARD_BORDER_OUTSET
            cardHeight = Math.max(44, cardRect.bottom - liveTop)
          } else {
            cardHeight = cardRect.height
          }
        }

        const liveEdge = morphActions.getLiveEdgeOffset()
        const edgeOffset =
          liveEdge !== null
            ? liveEdge
            : aside.getBoundingClientRect().width > 148
              ? SIDEBAR_DELTA_W
              : 0

        flipSnapshotRef.current = { rects, cardHeight, edgeOffset }
      },
      read: (m: SidebarMorphState) => {
        const snap = flipSnapshotRef.current
        flipSnapshotRef.current = null
        const aside = asideRef.current
        if (!aside) {
          readPlanRef.current = null
          return
        }

        const toEdge = m.dir === 'collapsing' ? 0 : SIDEBAR_DELTA_W
        const fromEdge = snap
          ? snap.edgeOffset
          : m.dir === 'collapsing'
            ? SIDEBAR_DELTA_W
            : 0

        const flipEntries: Array<{ el: HTMLElement; first: DOMRect; last: DOMRect }> = []
        if (snap) {
          aside.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
            const id = el.dataset.flip
            if (!id || typeof el.animate !== 'function') return
            const first = snap.rects.get(id)
            if (!first) return
            flipEntries.push({ el, first, last: el.getBoundingClientRect() })
          })
        }

        const card = bottomCardRef.current
        const lastCardH = card ? card.getBoundingClientRect().height : null

        readPlanRef.current = {
          fromEdge,
          toEdge,
          fromShift: SIDEBAR_DELTA_W - fromEdge,
          toShift: SIDEBAR_DELTA_W - toEdge,
          firstCardH: snap?.cardHeight ?? lastCardH,
          lastCardH,
          flipEntries,
          isCollapsed: collapsedRef.current,
        }

        // The rail's scroll range differs between widths; hold an offset the new layout can show.
        const held = navScrollRef.current
        if (held) {
          const room = (el: HTMLElement | null) => (el ? Math.max(0, el.scrollHeight - el.clientHeight) : 0)
          const fit = {
            main: Math.min(held.main, room(mainNavRef.current)),
            sub: Math.min(held.sub, room(subNavRef.current)),
          }
          navShiftRef.current = { main: held.main - fit.main, sub: held.sub - fit.sub }
          navScrollRef.current = fit
        }
      },
      write: () => {
        const held = navScrollRef.current
        if (held) {
          if (mainNavRef.current) mainNavRef.current.style.marginTop = `${-held.main}px`
          if (subNavRef.current) subNavRef.current.style.marginTop = `${-held.sub}px`
        }
        const plan = readPlanRef.current
        readPlanRef.current = null
        const aside = asideRef.current
        if (!plan || !aside) return

        const opts: KeyframeAnimationOptions = {
          duration: MORPH_MS,
          easing: MORPH_EASE,
          fill: 'both',
        }
        const anims: Animation[] = []

        // Glide the nav list from its old scroll position to the clamped one with the morph
        // (animates `translate`, so it composes with the menu slide's `transform`).
        const shift = navShiftRef.current
        navShiftRef.current = null
        if (shift) {
          // Only the visible list; the hidden one is parked off-canvas with `translate`.
          const subVisible = prevMenuOpenRef.current
          const el = subVisible ? subNavRef.current : mainNavRef.current
          const dy = subVisible ? shift.sub : shift.main
          if (el && dy > 0 && typeof el.animate === 'function') {
            anims.push(el.animate([{ translate: `0 ${-dy}px` }, { translate: '0 0' }], { ...opts, fill: 'backwards' }))
          }
        }
        const { fromEdge, toEdge, fromShift, toShift, firstCardH, lastCardH, flipEntries, isCollapsed } = plan

        // 1. Single rectangular clip for top header + CTA + nav stack (free hardware scissor).
        const uClip = upperClipRef.current
        const uCounter = upperCounterRef.current
        if (uClip && uCounter && typeof uClip.animate === 'function') {
          anims.push(
            uClip.animate(
              [
                { transform: `translate3d(${-fromShift}px, 0, 0)` },
                { transform: `translate3d(${-toShift}px, 0, 0)` },
              ],
              opts
            ),
            uCounter.animate(
              [
                { transform: `translate3d(${fromShift}px, 0, 0)` },
                { transform: `translate3d(${toShift}px, 0, 0)` },
              ],
              opts
            )
          )
        }

        // 2. Telescoping pill right semicircular caps (Create prompt + active nav/submenu row).
        aside.querySelectorAll<HTMLElement>('[data-pill-right]').forEach((el) => {
          if (typeof el.animate !== 'function') return
          anims.push(
            el.animate(
              [
                { transform: `translate3d(${-fromShift}px, 0, 0)` },
                { transform: `translate3d(${-toShift}px, 0, 0)` },
              ],
              opts
            )
          )
        })

        // 3. Nav divider horizontal scale (origin-left).
        const divider = aside.querySelector<HTMLElement>('[data-morph-divider]')
        if (divider && typeof divider.animate === 'function') {
          const targetW = isCollapsed ? COLLAPSED_INNER_W : RAIL_INNER_W
          const fromScale = (COLLAPSED_INNER_W + fromEdge) / targetW
          const toScale = (COLLAPSED_INNER_W + toEdge) / targetW
          anims.push(
            divider.animate(
              [
                { transform: `scaleX(${fromScale})` },
                { transform: `scaleX(${toScale})` },
              ],
              opts
            )
          )
        }

        // 4. 4-quadrant GPU-composited morphing bottom deck (fixed H=280px -> zero layout mutation).
        const br = cardBrRef.current
        const tl = cardTlRef.current
        const tr = cardTrRef.current
        if (br && tl && tr && lastCardH !== null && firstCardH !== null) {
          const maxInnerH = CARD_PLATE_H - CARD_BORDER_OUTSET * 2
          const fromDY = maxInnerH - firstCardH
          const toDY = maxInnerH - lastCardH

          if (typeof br.animate === 'function') {
            anims.push(
              br.animate(
                [
                  { transform: `translate3d(${-fromShift}px, 0, 0)` },
                  { transform: `translate3d(${-toShift}px, 0, 0)` },
                ],
                opts
              )
            )
          }
          if (typeof tl.animate === 'function') {
            anims.push(
              tl.animate(
                [
                  { transform: `translate3d(0, ${fromDY}px, 0)` },
                  { transform: `translate3d(0, ${toDY}px, 0)` },
                ],
                opts
              )
            )
          }
          if (typeof tr.animate === 'function') {
            anims.push(
              tr.animate(
                [
                  { transform: `translate3d(${-fromShift}px, ${fromDY}px, 0)` },
                  { transform: `translate3d(${-toShift}px, ${toDY}px, 0)` },
                ],
                opts
              )
            )
          }
        }

        // 5. Horizontal-only clip on expanded bottom-deck content so wide tracks stay inside the growing deck.
        const dClip = deckClipRef.current
        const dCounter = deckCounterRef.current
        if (dClip && dCounter && !isCollapsed && typeof dClip.animate === 'function') {
          anims.push(
            dClip.animate(
              [
                { transform: `translate3d(${-fromShift}px, 0, 0)` },
                { transform: `translate3d(${-toShift}px, 0, 0)` },
              ],
              opts
            ),
            dCounter.animate(
              [
                { transform: `translate3d(${fromShift}px, 0, 0)` },
                { transform: `translate3d(${toShift}px, 0, 0)` },
              ],
              opts
            )
          )
        }

        // 6. 2D shared-element FLIP for all 5 persistent icons.
        for (const { el, first, last } of flipEntries) {
          const dx = first.left + first.width / 2 - (last.left + last.width / 2)
          const dy = first.top + first.height / 2 - (last.top + last.height / 2)
          const sx = last.width > 0 ? first.width / last.width : 1
          const sy = last.height > 0 ? first.height / last.height : 1
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.02) continue
          anims.push(
            el.animate(
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
                { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
              ],
              opts
            )
          )
        }

        animsRef.current = anims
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
    return morphActions.registerParticipant(participant)
  }, [inDrawer, morphActions])

  useLayoutEffect(() => {
    if (morphing) return
    const saved = navScrollRef.current
    navScrollRef.current = null
    if (!saved) return
    for (const [el, top] of [
      [mainNavRef.current, saved.main],
      [subNavRef.current, saved.sub],
    ] as const) {
      if (!el) continue
      el.style.marginTop = ''
      el.scrollTop = top
    }
  }, [morphing])

  const navScrollClass = morphing ? undefined : 'nav-scroll -mx-2.5 px-2.5'

  const rowIdleClass = cn(ROW_BASE, !morphing && 'transition-colors duration-100', ROW_IDLE)
  const rowActiveClass = cn(ROW_BASE, morphing ? 'text-on-nav-active' : ROW_ACTIVE)

  // Absolute-positioned label slot inside each pill so labels glide & fade without
  // pushing the collapsed 44px circle wider or flickering ellipsis mid-glide.
  const labelSlot = cn(
    'pointer-events-none absolute inset-y-0 left-[44px] z-10 flex items-center gap-2 whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
    inDrawer ? 'right-3.5' : 'w-[156px]',
    collapsed
      ? '-translate-x-2 opacity-0 duration-180'
      : 'translate-x-0 opacity-100 delay-[70ms] duration-[280ms]'
  )

  const withTooltip = (key: string, label: string, node: ReactNode) =>
    collapsed ? (
      <Tooltip key={key} content={label} side="right">
        {node}
      </Tooltip>
    ) : (
      <Fragment key={key}>{node}</Fragment>
    )

  return (
    <aside
      ref={asideRef}
      className={cn(
        'hybrid-dark relative flex h-full shrink-0 flex-col text-on-surface select-none',
        inDrawer
          ? 'w-full overflow-hidden bg-surface-dim pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))]'
          : morphing
            ? 'z-30 w-[64px] overflow-visible bg-transparent'
            : cn(
                'overflow-hidden bg-surface-dim [contain:layout_style]',
                collapsed ? 'w-[64px]' : 'w-[232px]'
              )
      )}
    >
      <div
        className={cn(
          'relative z-10 flex h-full shrink-0 flex-col px-2.5 py-2.5',
          inDrawer ? 'w-full' : collapsed ? 'w-[64px]' : 'w-[232px]'
        )}
      >
        {/* Single rectangular clip for brand + Create prompt + nav stack during morph (0 FBOs!) */}
        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col',
            morphing && 'overflow-hidden'
          )}
          style={morphing ? { width: RAIL_INNER_W } : undefined}
        >
          <div
            ref={upperClipRef}
            className={cn(
              'flex min-h-0 flex-1 flex-col',
              morphing && 'overflow-hidden will-change-transform'
            )}
            style={morphing ? { width: RAIL_INNER_W } : undefined}
          >
            <div
              ref={upperCounterRef}
              className={cn(
                'flex min-h-0 flex-1 flex-col',
                morphing && 'will-change-transform'
              )}
              style={morphing ? { width: collapsed ? COLLAPSED_INNER_W : RAIL_INNER_W } : undefined}
            >
              {/* Top brand row: BrandMark stays anchored in the 44px rail slot; drawer keeps Close */}
              <div className="relative mb-3 flex h-9 items-center">
                <button
                  type="button"
                  onClick={() => onSelectSection('chat')}
                  aria-label={collapsed ? 'Protocol APDS — Go to Chat' : undefined}
                  className="relative flex h-9 w-full cursor-pointer items-center overflow-hidden rounded-full text-left focus:outline-none"
                >
                  <span className={ICON_SLOT}>
                    <BrandMark className="h-5 w-5 shrink-0 text-primary-ink" />
                  </span>
                  <span
                    aria-hidden={collapsed || undefined}
                    className={cn(
                      'pointer-events-none absolute inset-y-0 left-[44px] flex items-center whitespace-nowrap type-display text-[13.5px] uppercase text-on-surface transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
                      collapsed
                        ? '-translate-x-2 opacity-0 duration-180'
                        : 'translate-x-0 opacity-100 delay-[60ms] duration-[280ms]'
                    )}
                  >
                    Protocol<span className="text-on-surface-muted">/</span>APDS
                  </span>
                </button>

                {inDrawer && (
                  <Tooltip content="Close navigation" side="right">
                    <button
                      type="button"
                      onClick={onToggleCollapse}
                      aria-label="Close navigation"
                      className="relative z-10 ml-auto mr-1 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
                    >
                      <Icon name="close" size={19} />
                    </button>
                  </Tooltip>
                )}
              </div>

              {/* Primary Pill CTA */}
              <div className="mb-3">
                <Tooltip content="Create new prompt" side="right">
                  <button
                    type="button"
                    onClick={onNewPrompt}
                    aria-label={collapsed ? 'Create prompt' : undefined}
                    className={cn(
                      'group relative flex h-10 w-full cursor-pointer items-center whitespace-nowrap rounded-full text-[13.5px] font-medium text-on-primary-container',
                      morphing ? 'overflow-visible' : 'overflow-hidden'
                    )}
                  >
                    {morphing ? (
                      <TelescopingPillPlate plateClass={CTA_PLATE} />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'pointer-events-none absolute inset-0 z-0 rounded-full transition-colors duration-100 group-hover:bg-primary-container-hover',
                          CTA_PLATE
                        )}
                      />
                    )}
                    <span className={ICON_SLOT}>
                      <Icon name="add" size={20} />
                    </span>
                    <span
                      aria-hidden={collapsed || undefined}
                      className={cn(
                        'pointer-events-none absolute inset-y-0 left-[44px] z-10 flex w-[152px] items-center whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
                        collapsed
                          ? '-translate-x-2 opacity-0 duration-180'
                          : 'translate-x-0 opacity-100 delay-[60ms] duration-[280ms]'
                      )}
                    >
                      Create prompt
                    </span>
                  </button>
                </Tooltip>
              </div>

              {/* Sliding navigation stack: root menu ⇄ drill-down sub-menu */}
              <div
                className={cn(
                  'relative -mx-2.5 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] px-2.5',
                  morphing ? 'overflow-x-visible overflow-y-clip' : 'overflow-hidden'
                )}
              >
                <nav
                  ref={mainNavRef}
                  aria-label="Main"
                  inert={menuOpen}
                  className={cn(
                    'flex min-h-0 min-w-0 flex-col gap-0.5 [contain:layout_style] will-change-[transform,opacity] [grid-area:1/1]',
                    navScrollClass,
                    menuOpen ? 'pointer-events-none -translate-x-[32%] opacity-0' : 'translate-x-0 opacity-100'
                  )}
                >
                  {NAV_ITEMS.map((item) => {
                    const active = activeSection === item.id
                    const hasSub = Boolean(subMenus[item.id])
                    return withTooltip(
                      item.id,
                      item.label,
                      <button
                        type="button"
                        onClick={() => onSelectSection(item.id)}
                        aria-label={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          active ? rowActiveClass : rowIdleClass,
                          morphing ? 'overflow-visible' : 'overflow-hidden'
                        )}
                      >
                        {morphing && active && <TelescopingPillPlate plateClass={ROW_ACTIVE_PLATE} />}
                        <span className={ICON_SLOT}>
                          <Icon
                            name={item.icon}
                            size={19}
                            filled={active}
                            className={active ? 'text-nav-active-icon' : undefined}
                          />
                        </span>
                        <span aria-hidden={collapsed || undefined} className={labelSlot}>
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge && (
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[10px] font-medium',
                                active
                                  ? 'bg-primary text-on-primary'
                                  : 'bg-surface-container-high text-on-surface-variant'
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                          {item.notify && !active && <NotifyDot />}
                          {hasSub && (
                            <Icon
                              name="chevron_right"
                              size={16}
                              className={cn('-mr-1', active ? 'text-on-nav-active/80' : 'text-on-surface-muted')}
                            />
                          )}
                        </span>
                      </button>
                    )
                  })}

                  <div
                    data-morph-divider={morphing ? '' : undefined}
                    className={cn('my-2.5 h-px shrink-0 origin-left bg-outline-variant/70', morphing && 'will-change-transform')}
                  />

                  <Tooltip content={hasApiKey ? 'API key connected' : 'Get / set API key'} side="right">
                    <button
                      type="button"
                      onClick={onOpenApiKeys}
                      aria-label={collapsed ? 'Get API key' : undefined}
                      className={cn(rowIdleClass, morphing ? 'overflow-visible' : 'overflow-hidden')}
                    >
                      <span className={ICON_SLOT}>
                        <Icon name="key" size={19} className={hasApiKey ? 'text-tertiary' : undefined} />
                      </span>
                      <span aria-hidden={collapsed || undefined} className={labelSlot}>
                        <span className="flex-1 truncate text-left">Get API key</span>
                        {hasApiKey && (
                          <span className="h-2 w-2 rounded-full bg-tertiary" title="Live API enabled" />
                        )}
                      </span>
                    </button>
                  </Tooltip>

                  <span
                    aria-hidden={collapsed || undefined}
                    className={cn(
                      // Keeps its height in the rail (fades only) so collapsing never shifts the rows below it.
                      'shrink-0 overflow-hidden whitespace-nowrap px-3.5 pb-1 pt-3 type-label text-on-surface-muted transition-opacity duration-180',
                      collapsed ? 'opacity-0' : 'opacity-100'
                    )}
                  >
                    Recent
                  </span>
                  {RECENT_PROMPTS.map((prompt) =>
                    withTooltip(
                      prompt.id,
                      prompt.title,
                      <button
                        type="button"
                        onClick={() => onSelectSection('chat')}
                        aria-label={collapsed ? prompt.title : undefined}
                        className={cn(rowIdleClass, morphing ? 'overflow-visible' : 'overflow-hidden')}
                      >
                        <span className={ICON_SLOT}>
                          <Icon name="history" size={18} />
                        </span>
                        <span aria-hidden={collapsed || undefined} className={labelSlot}>
                          <span className="flex-1 truncate text-left text-[13px]">{prompt.title}</span>
                        </span>
                      </button>
                    )
                  )}
                </nav>

                {shownMenu && (
                  <nav
                    ref={subNavRef}
                    aria-label={shownMenu.title}
                    inert={!menuOpen}
                    className={cn(
                      'flex min-h-0 min-w-0 flex-col gap-0.5 [contain:layout_style] will-change-[transform,opacity] [grid-area:1/1]',
                      navScrollClass,
                      menuOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-full opacity-0'
                    )}
                  >
                    {withTooltip(
                      'back',
                      'Back to main menu',
                      <button
                        type="button"
                        onClick={onCloseMenu}
                        aria-label={collapsed ? 'Back to main menu' : undefined}
                        className={cn(rowIdleClass, 'mb-1', morphing ? 'overflow-visible' : 'overflow-hidden')}
                      >
                        <span className={ICON_SLOT}>
                          <Icon name="arrow_back" size={19} />
                        </span>
                        <span aria-hidden={collapsed || undefined} className={labelSlot}>
                          <span className="flex-1 truncate text-left text-[14px] text-on-surface">
                            {shownMenu.title}
                          </span>
                        </span>
                      </button>
                    )}

                    <span
                      aria-hidden={collapsed || undefined}
                      className={cn(
                        'shrink-0 overflow-hidden whitespace-nowrap px-3.5 type-label text-on-surface-muted transition-opacity duration-180',
                        collapsed ? 'h-0 py-0 opacity-0' : 'pb-1 pt-1.5 opacity-100'
                      )}
                    >
                      Browse
                    </span>

                    {shownMenu.items.map((sub) => {
                      const active = shownMenu.activeId === sub.id
                      return withTooltip(
                        sub.id,
                        sub.label,
                        <button
                          type="button"
                          onClick={() => {
                            captureSubActiveTop()
                            shownMenu.onSelect(sub.id)
                          }}
                          aria-label={collapsed ? sub.label : undefined}
                          aria-current={active ? 'true' : undefined}
                          className={cn(
                            active ? cn(ROW_BASE, 'text-on-nav-active') : rowIdleClass,
                            'overflow-visible'
                          )}
                        >
                          {active &&
                            (morphing ? (
                              <TelescopingPillPlate plateClass={ROW_ACTIVE_PLATE} />
                            ) : (
                              <span
                                aria-hidden="true"
                                data-submenu-active-plate=""
                                className="pointer-events-none absolute inset-0 z-0 will-change-transform"
                              >
                                <span className={cn('block h-full w-full rounded-full', ROW_ACTIVE_PLATE)} />
                              </span>
                            ))}
                          <span className={ICON_SLOT}>
                            <Icon
                              name={sub.icon}
                              size={18}
                              filled={active}
                              className={active ? 'text-nav-active-icon' : undefined}
                            />
                          </span>
                          <span aria-hidden={collapsed || undefined} className={labelSlot}>
                            <span className="flex-1 truncate text-left">{sub.label}</span>
                            {sub.count !== undefined && (
                              <span
                                className={cn(
                                  'font-mono text-[11px] tabular-nums',
                                  active ? 'text-on-nav-active/70' : 'text-on-surface-muted'
                                )}
                              >
                                {sub.count}
                              </span>
                            )}
                          </span>
                        </button>
                      )
                    })}
                  </nav>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom panel: 4-quadrant GPU deck morph + shared-element 2D FLIP icons */}
        <div className="mt-auto pt-2">
          <div
            ref={bottomCardRef}
            className={cn(
              'relative flex w-full flex-col justify-end gap-0.5 rounded-2xl',
              morphing
                ? 'bg-transparent ring-0'
                : 'bg-surface-container/70 ring-1 ring-outline-variant/70',
              collapsed ? 'p-1' : 'p-1.5'
            )}
          >
            {/* Morph-only 4-quadrant non-overlapping GPU rounded deck (fixed H=280px -> zero layout mutation!) */}
            {morphing && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-px -left-px z-0"
                style={{ width: CARD_PLATE_W, height: CARD_PLATE_H }}
              >
                {/* Bottom-Left (static) */}
                <div
                  className="absolute bottom-0 left-0 overflow-hidden"
                  style={{ width: CARD_CUT, height: CARD_CUT }}
                >
                  <div
                    className="sidebar-card-surface absolute bottom-0 left-0"
                    style={{ width: CARD_PLATE_W, height: CARD_PLATE_H }}
                  />
                </div>
                {/* Bottom-Right (slides horizontally -δX) */}
                <div
                  className="absolute bottom-0 overflow-hidden"
                  style={{ left: CARD_CUT, width: CARD_PLATE_W - CARD_CUT, height: CARD_CUT }}
                >
                  <div
                    ref={cardBrRef}
                    className="sidebar-card-surface absolute bottom-0 will-change-transform"
                    style={{ left: -CARD_CUT, width: CARD_PLATE_W, height: CARD_PLATE_H }}
                  />
                </div>
                {/* Top-Left (slides vertically +δY) */}
                <div
                  className="absolute top-0 left-0 overflow-hidden"
                  style={{ width: CARD_CUT, bottom: CARD_CUT }}
                >
                  <div
                    ref={cardTlRef}
                    className="sidebar-card-surface absolute top-0 left-0 will-change-transform"
                    style={{ width: CARD_PLATE_W, height: CARD_PLATE_H }}
                  />
                </div>
                {/* Top-Right (slides -δX, +δY) */}
                <div
                  className="absolute top-0 overflow-hidden"
                  style={{ left: CARD_CUT, width: CARD_PLATE_W - CARD_CUT, bottom: CARD_CUT }}
                >
                  <div
                    ref={cardTrRef}
                    className="sidebar-card-surface absolute top-0 will-change-transform"
                    style={{ left: -CARD_CUT, width: CARD_PLATE_W, height: CARD_PLATE_H }}
                  />
                </div>
              </div>
            )}

            {/* Inner deck items: horizontal-only clip on expand so wide tracks never poke out while vertical FLIPs stay unclipped */}
            <div
              className={cn(
                'relative z-10 flex w-full flex-col justify-end gap-0.5',
                morphing && !collapsed && 'overflow-x-clip overflow-y-visible'
              )}
            >
              <div
                ref={deckClipRef}
                className={cn(
                  'flex w-full flex-col justify-end gap-0.5',
                  morphing && !collapsed && 'overflow-x-clip overflow-y-visible will-change-transform'
                )}
              >
                <div
                  ref={deckCounterRef}
                  className={cn(
                    'flex w-full flex-col justify-end gap-0.5',
                    morphing && !collapsed && 'will-change-transform'
                  )}
                >
                  {!collapsed && (
                    <div className={cn('overflow-hidden', bloom)}>
                      <HudRailDecor className="mx-2 mb-1.5 mt-1 h-[52px] w-[184px] text-on-surface-muted/50" />
                    </div>
                  )}

                  {collapsed ? (
                    <Tooltip content={`Theme: ${THEME_LABELS[theme]} (click to switch)`} side="right">
                      <button
                        type="button"
                        onClick={() => onSelectTheme(nextThemeMode(theme))}
                        aria-label={`Switch theme, current ${THEME_LABELS[theme]}`}
                        className={cn(rowIdleClass, 'overflow-visible px-0')}
                      >
                        <span className={DECK_ICON_SLOT}>
                          <span data-flip="theme-icon" className="inline-flex items-center justify-center">
                            <Icon name={THEME_ICONS[theme]} size={18} />
                          </span>
                        </span>
                      </button>
                    </Tooltip>
                  ) : (
                    <div
                      role="radiogroup"
                      aria-label="Theme mode"
                      className="mb-1 grid grid-cols-3 rounded-full bg-surface-dim/80 p-0.5 ring-1 ring-outline-variant/60"
                    >
                      {THEME_OPTIONS.map((opt) => {
                        const selected = opt.mode === theme
                        return (
                          <button
                            key={opt.mode}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => onSelectTheme(opt.mode)}
                            className={cn(
                              'inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded-full text-[11.5px] font-medium transition-colors duration-100',
                              selected
                                ? 'bg-surface-container-highest text-on-surface shadow-xs'
                                : 'text-on-surface-muted hover:text-on-surface'
                            )}
                          >
                            <span
                              data-flip={selected ? 'theme-icon' : undefined}
                              className="inline-flex items-center justify-center"
                            >
                              <Icon
                                name={THEME_ICONS[opt.mode]}
                                size={14}
                                className={selected ? 'text-primary-ink' : undefined}
                              />
                            </span>
                            <span className={bloom}>{opt.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  <Tooltip content="View source on GitHub" side="right">
                    <a
                      href="https://github.com/AyanoT1/protocol-apds"
                      target="_blank"
                      rel="noreferrer"
                      aria-label={collapsed ? 'GitHub repo' : undefined}
                      className={cn(rowIdleClass, 'overflow-visible px-0 text-[13px]')}
                    >
                      <span className={DECK_ICON_SLOT}>
                        <span data-flip="github-icon" className="inline-flex shrink-0 items-center justify-center">
                          <Icon name="code" size={18} />
                        </span>
                      </span>
                      {!collapsed && <span className={cn('truncate pr-2.5', bloom)}>GitHub repo</span>}
                    </a>
                  </Tooltip>

                  {collapsed ? (
                    <>
                      <Tooltip content="Settings" side="right">
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          aria-label="Settings"
                          className={cn(rowIdleClass, 'overflow-visible px-0')}
                        >
                          <span className={DECK_ICON_SLOT}>
                            <span data-flip="settings-gear" className="inline-flex items-center justify-center">
                              <Icon name="settings" size={19} />
                            </span>
                          </span>
                        </button>
                      </Tooltip>
                      <div className="mx-1 my-1 h-px bg-outline-variant/70" />
                      <Tooltip content={`${PROFILE.name} · Settings`} side="right">
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          aria-label={`${PROFILE.name}, open settings`}
                          className="inline-flex h-(--nav-row-h) w-full cursor-pointer items-center overflow-visible rounded-full hover:bg-surface-container-high"
                        >
                          <span className={DECK_ICON_SLOT}>
                            <span data-flip="profile-avatar" className="inline-flex items-center justify-center">
                              <ProfileAvatar size={28} />
                            </span>
                          </span>
                        </button>
                      </Tooltip>
                    </>
                  ) : (
                    <>
                      <div className="mx-1 my-1 h-px bg-outline-variant/70" />
                      <div className="flex items-center gap-1.5">
                        <span className={DECK_ICON_SLOT}>
                          <span data-flip="profile-avatar" className="inline-flex shrink-0 items-center justify-center">
                            <ProfileAvatar size={30} />
                          </span>
                        </span>
                        <span className={cn('flex min-w-0 flex-1 flex-col leading-tight', bloom)}>
                          <span className="truncate text-[13px] font-semibold text-on-surface">{PROFILE.name}</span>
                          <span className="truncate text-[11.5px] text-on-surface-muted">{PROFILE.role}</span>
                        </span>
                        <Tooltip content="Settings" side="right">
                          <button
                            type="button"
                            onClick={onOpenSettings}
                            aria-label="Settings"
                            className="inline-flex h-(--nav-row-h) w-(--nav-row-h) shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
                          >
                            <span data-flip="settings-gear" className="inline-flex items-center justify-center">
                              <Icon name="settings" size={19} />
                            </span>
                          </button>
                        </Tooltip>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
})

/**
 * Target-style marker for something new or updated.
 * Static ring + center dot share one 14×14 SVG (cx=7, cy=7) so centering is
 * mathematically exact. The expanding pulse ring sits in a separate sibling
 * 14×14 SVG so transform/opacity animate strictly on the GPU compositor with
 * identical center coordinates.
 */
export function NotifyDot({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Updated"
      className={cn('relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center', className)}
    >
      <svg
        viewBox="0 0 14 14"
        aria-hidden="true"
        className="notify-pulse-ring pointer-events-none absolute inset-0 h-3.5 w-3.5 overflow-visible"
      >
        <circle cx="7" cy="7" r="5.25" fill="none" stroke="var(--notify-ring)" strokeWidth="1" />
      </svg>
      <svg
        viewBox="0 0 14 14"
        aria-hidden="true"
        className="relative h-3.5 w-3.5 overflow-visible filter-(--notify-glow)"
      >
        <circle cx="7" cy="7" r="5.25" fill="var(--notify-bg)" stroke="var(--notify-ring)" strokeWidth="1.4" />
        <circle cx="7" cy="7" r="2.25" fill="var(--notify-core)" />
      </svg>
    </span>
  )
}

/**
 * Workspace-header sidebar collapse/expand button (shadcn/ui docs & Apple Split
 * View pattern): sits inline with the view title + subtle vertical divider,
 * with a generous 36px desktop / 40px touch target. Reads toggle state from
 * context so toggling never re-renders memoized workspace views.
 */
export const SidebarTrigger = memo(function SidebarTrigger() {
  const ctx = useSidebarToggle()
  if (!ctx) return null
  const { collapsed, toggle } = ctx
  return (
    <span className="hidden sm:inline-flex items-center gap-2 -ml-1.5 shrink-0">
      <Tooltip content={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'} side="bottom">
        <button
          type="button"
          onClick={toggle}
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          className="inline-flex h-[36px] w-[36px] [@media(pointer:coarse)]:h-[40px] [@media(pointer:coarse)]:w-[40px] cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
        >
          <Icon name={collapsed ? 'dock_to_right' : 'dock_to_left'} size={19} />
        </button>
      </Tooltip>
      <span aria-hidden="true" className="h-4 w-px bg-outline-variant" />
    </span>
  )
})

/** The signed-in user's avatar (placeholder image until auth exists). */
export function ProfileAvatar({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <img
      src={PROFILE.avatarUrl}
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 rounded-full object-cover ring-2 ring-surface-dim', className)}
      style={{ width: size, height: size }}
    />
  )
}
