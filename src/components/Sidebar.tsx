import { Fragment, memo, useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Tooltip } from '@/components/ui/tooltip'
import { HudRailDecor } from '@/components/HudRailDecor'
import type { NavSection } from '@/types/studio'
import { UI_COMPONENT_COUNT } from '@/data/navigation'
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

const ROW =
  'relative flex h-(--nav-row-h) w-full cursor-pointer items-center overflow-hidden whitespace-nowrap rounded-full text-[13.5px] font-medium transition-colors duration-100'
const ICON_SLOT = 'inline-flex h-full w-[44px] shrink-0 items-center justify-center'
const DECK_ICON_SLOT = 'inline-flex h-full w-[36px] shrink-0 items-center justify-center'
const ROW_IDLE = 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
/** Active rows: graphite plate (light) / raised graphite (dark) with terrain lines. */
const ROW_ACTIVE = 'topo topo-inverse bg-nav-active text-on-nav-active [--topo-size:420px]'

const MORPH_MS = 380
const MORPH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

interface FlipSnapshot {
  rects: Map<string, DOMRect>
  cardHeight: number | null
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
  const asideRef = useRef<HTMLElement | null>(null)
  const bottomCardRef = useRef<HTMLDivElement | null>(null)
  const flipSnapshotRef = useRef<FlipSnapshot | null>(null)

  // Keep the last sub-menu mounted while it slides back out.
  const lastMenuRef = useRef<NavSection | null>(openMenu)
  if (openMenu) lastMenuRef.current = openMenu
  const shownMenuId = lastMenuRef.current
  const shownMenu = shownMenuId ? subMenus[shownMenuId] : undefined
  const menuOpen = Boolean(openMenu && subMenus[openMenu])

  // Track expand/collapse direction so bloom-in only plays on user toggle, never on initial paint.
  const prevCollapsedRef = useRef(collapsed)
  const justExpanded = prevCollapsedRef.current && !collapsed
  prevCollapsedRef.current = collapsed
  const bloom = justExpanded ? 'sidebar-bloom-in' : undefined

  const captureFlipSnapshot = () => {
    const aside = asideRef.current
    if (!aside) return
    const rects = new Map<string, DOMRect>()
    aside.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const id = el.dataset.flip
      if (id) rects.set(id, el.getBoundingClientRect())
    })
    const cardHeight = bottomCardRef.current ? bottomCardRef.current.getBoundingClientRect().height : null
    flipSnapshotRef.current = { rects, cardHeight }
  }

  const handleToggleCollapse = () => {
    if (!inDrawer) captureFlipSnapshot()
    onToggleCollapse()
  }

  // Shared-element WAAPI FLIP: physically glide Theme icon, GitHub icon, Profile Avatar,
  // and Settings gear from their old 2D coordinates into their new vertical/horizontal seats
  // in exact lockstep with the 380ms rail width glide, while smoothly morphing the bottom card height.
  useLayoutEffect(() => {
    const snap = flipSnapshotRef.current
    flipSnapshotRef.current = null
    const aside = asideRef.current
    if (!snap || !aside || inDrawer) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const opts: KeyframeAnimationOptions = { duration: MORPH_MS, easing: MORPH_EASE }

    // 1. Smoothly morph bottom deck container height alongside the width glide.
    const card = bottomCardRef.current
    if (card && snap.cardHeight !== null) {
      const nextHeight = card.getBoundingClientRect().height
      if (Math.abs(snap.cardHeight - nextHeight) > 1 && typeof card.animate === 'function') {
        card.animate(
          [
            { height: `${snap.cardHeight}px`, overflow: 'hidden' },
            { height: `${nextHeight}px`, overflow: 'hidden' },
          ],
          opts
        )
      }
    }

    // 2. FLIP every shared element in 2D. Because <aside> transitions width over the exact same
    //    MORPH_MS + MORPH_EASE curve, any layout-width delta cancels algebraically with translate3d,
    //    producing an exact straight/diagonal glide from First -> true Final with zero jump.
    aside.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const id = el.dataset.flip
      if (!id || typeof el.animate !== 'function') return
      const first = snap.rects.get(id)
      if (!first) return
      const last = el.getBoundingClientRect()
      const dx = first.left + first.width / 2 - (last.left + last.width / 2)
      const dy = first.top + first.height / 2 - (last.top + last.height / 2)
      const sx = last.width > 0 ? first.width / last.width : 1
      const sy = last.height > 0 ? first.height / last.height : 1
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.02) return
      el.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
        ],
        opts
      )
    })
  }, [collapsed, inDrawer])

  // Absolute-positioned label slot inside each pill so labels glide & fade without
  // pushing the collapsed 44px circle wider or causing mid-glide text wrap jitter.
  const labelSlot = cn(
    'pointer-events-none absolute inset-y-0 left-[44px] right-3 flex items-center gap-2 whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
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
        'hybrid-dark flex h-full shrink-0 flex-col overflow-hidden bg-surface-dim px-2.5 py-2.5 text-on-surface [contain:layout_style] transition-[width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] select-none',
        inDrawer
          ? 'w-full pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))]'
          : collapsed
            ? 'w-[64px]'
            : 'w-[232px]'
      )}
    >
      {/* Top brand + collapse toggle: toggle rides the right edge smoothly into center */}
      <div className="relative mb-3 flex h-8 items-center px-1.5">
        <button
          type="button"
          tabIndex={collapsed ? -1 : undefined}
          aria-hidden={collapsed || undefined}
          onClick={() => onSelectSection('chat')}
          className={cn(
            'absolute left-1.5 flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full py-1 pr-2 text-left transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none',
            collapsed
              ? 'pointer-events-none -translate-x-2.5 opacity-0 duration-180'
              : 'translate-x-0 opacity-100 delay-[60ms] duration-[280ms]'
          )}
        >
          <BrandMark className="h-5 w-5 shrink-0 text-primary-ink" />
          <span className="type-display text-[14px] uppercase text-on-surface">
            Tonal<span className="text-on-surface-muted">/</span>Studio
          </span>
        </button>

        <Tooltip content={inDrawer ? 'Close navigation' : collapsed ? 'Expand navigation' : 'Collapse navigation'} side="right">
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-label={inDrawer ? 'Close navigation' : 'Toggle sidebar'}
            className="relative z-10 ml-auto inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
          >
            <Icon name={inDrawer ? 'close' : collapsed ? 'dock_to_right' : 'dock_to_left'} size={18} />
          </button>
        </Tooltip>
      </div>

      {/* Primary Pill CTA */}
      <div className="mb-3">
        <Tooltip content="Create new prompt" side="right">
          <button
            type="button"
            onClick={onNewPrompt}
            aria-label={collapsed ? 'Create prompt' : undefined}
            className="relative flex h-10 w-full cursor-pointer items-center overflow-hidden whitespace-nowrap rounded-full bg-primary-container inset-ring inset-ring-primary-container-edge text-[13.5px] font-medium text-on-primary-container transition-colors duration-100 hover:bg-primary-container-hover"
          >
            <span className={ICON_SLOT}>
              <Icon name="add" size={20} />
            </span>
            <span
              aria-hidden={collapsed || undefined}
              className={cn(
                'pointer-events-none absolute inset-y-0 left-[44px] right-4 flex items-center whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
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
      <div className="relative -mx-2.5 grid flex-1 overflow-hidden px-2.5">
        <nav
          aria-label="Main"
          inert={menuOpen}
          className={cn(
            'flex min-w-0 flex-col gap-0.5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] [grid-area:1/1]',
            menuOpen ? 'pointer-events-none -translate-x-[35%] opacity-0' : 'translate-x-0 opacity-100'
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
                className={cn(ROW, active ? ROW_ACTIVE : ROW_IDLE)}
              >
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

          <div className="my-2.5 h-px bg-outline-variant/70" />

          <Tooltip content={hasApiKey ? 'API key connected' : 'Get / set API key'} side="right">
            <button type="button" onClick={onOpenApiKeys} aria-label={collapsed ? 'Get API key' : undefined} className={cn(ROW, ROW_IDLE)}>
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
        </nav>

        {shownMenu && (
          <nav
            aria-label={shownMenu.title}
            inert={!menuOpen}
            className={cn(
              'flex min-w-0 flex-col gap-0.5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] [grid-area:1/1]',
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
                className={cn(ROW, 'mb-1', ROW_IDLE)}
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
                'overflow-hidden whitespace-nowrap px-3.5 type-label text-on-surface-muted transition-[opacity,height,padding] duration-200',
                collapsed ? 'h-0 py-0 opacity-0' : 'pb-1 pt-1.5 opacity-100'
              )}
            >
              Browse
            </span>

            {shownMenu.items.map((sub, i) => {
              const active = shownMenu.activeId === sub.id
              return withTooltip(
                sub.id,
                sub.label,
                <button
                  type="button"
                  onClick={() => shownMenu.onSelect(sub.id)}
                  aria-label={collapsed ? sub.label : undefined}
                  aria-current={active ? 'true' : undefined}
                  style={{ transitionDelay: menuOpen ? `${60 + i * 25}ms` : '0ms' }}
                  className={cn(
                    ROW,
                    'transition-[background-color,color,transform,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)]',
                    menuOpen ? 'translate-x-0 opacity-100' : 'translate-x-3 opacity-0',
                    active ? ROW_ACTIVE : ROW_IDLE
                  )}
                >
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

      {/* Bottom panel: shared-element FLIP morphs Theme, GitHub, Avatar & Settings between deck & vertical dock */}
      <div className="mt-auto pt-2">
        <div
          ref={bottomCardRef}
          className={cn(
            'flex w-full flex-col justify-end gap-0.5 rounded-2xl bg-surface-container/70 ring-1 ring-outline-variant/70',
            collapsed ? 'p-1' : 'p-1.5'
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
                className={cn(ROW, 'overflow-visible px-0', ROW_IDLE)}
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
              href="https://github.com/AyanoT1/ai-studio-ui"
              target="_blank"
              rel="noreferrer"
              aria-label={collapsed ? 'GitHub repo' : undefined}
              className={cn(ROW, 'overflow-visible px-0 text-[13px]', ROW_IDLE)}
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
                  className={cn(ROW, 'overflow-visible px-0', ROW_IDLE)}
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
