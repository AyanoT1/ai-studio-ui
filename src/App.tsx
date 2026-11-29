import { memo, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  CATALOG_SUBNAV,
  LIBRARY_CATEGORY_COUNTS,
  LIBRARY_SUBNAV,
  type CatalogCategory,
  type LibraryCategory,
} from '@/data/navigation'
import {
  ARCHIVED_ACCENTS,
  THEME_ICONS,
  THEME_LABELS,
  nextThemeMode,
  type Density,
  type ThemeAccent,
  type ThemeMode,
} from '@/data/theme'
import { cn } from '@/lib/utils'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { BrandMark, ProfileAvatar, Sidebar, type SidebarSubMenu } from '@/components/Sidebar'
import { WorkspaceSheet } from '@/components/WorkspaceSheet'
import { SidebarMorphProvider, SidebarToggleProvider, useSidebarMorphActions } from '@/lib/sidebar-morph'
import { PROFILE } from '@/data/profile'
import { MEDIA, useMediaQuery } from '@/lib/use-media-query'
import { ComponentCatalogView } from '@/components/ComponentCatalogView'
import type { CommandItemSpec } from '@/components/ui/command'
import type { ToastItem } from '@/components/ui/toast'
import type { PendingChatAction } from '@/components/chat-store'
import { lazyNamed } from '@/lib/lazy'
import { useOverlay } from '@/lib/use-overlay'
import type { NavSection, SavedPrompt } from '@/types/studio'

const STORAGE_KEY_API = 'protocol-apds:gemini-api-key'
const STORAGE_KEY_THEME = 'protocol-apds:theme'
const STORAGE_KEY_ACCENT = 'protocol-apds:accent'
const STORAGE_KEY_DENSITY = 'protocol-apds:density'

const THEME_META_COLOR: Record<ThemeMode, string> = {
  dark: '#0e1011',
  hybrid: '#272c2e',
  light: '#e4e6e2',
}

function readStorage(key: string, legacyKey: string): string | null {
  return localStorage.getItem(key) ?? localStorage.getItem(legacyKey)
}

function loadAccent(): ThemeAccent {
  const saved = readStorage(STORAGE_KEY_ACCENT, 'ai-studio-ui:accent')
  return (saved === 'signal' || saved === 'cobalt') && !ARCHIVED_ACCENTS.includes(saved)
    ? saved
    : 'signal'
}

/*
 * Off-first-paint surfaces load on demand. Preloading happens on user intent
 * (pointer hover / keyboard focus / first interaction) so first load transfers
 * zero off-screen JS bytes on slow networks while navigation stays instant.
 */
const studioViews = () => import('@/components/StudioViews')
const ChatWorkbenchView = lazyNamed(() => import('@/components/ChatWorkbenchView'), 'ChatWorkbenchView')
const StreamRealtimeView = lazyNamed(studioViews, 'StreamRealtimeView')
const BuildView = lazyNamed(studioViews, 'BuildView')
const LibraryView = lazyNamed(studioViews, 'LibraryView')
const ApiKeyDialog = lazyNamed(studioViews, 'ApiKeyDialog')
const GetCodeDialog = lazyNamed(() => import('@/components/GetCodeDialog'), 'GetCodeDialog')
const SettingsDialog = lazyNamed(() => import('@/components/SettingsDialog'), 'SettingsDialog')
const CommandPalette = lazyNamed(() => import('@/components/ui/command'), 'CommandPalette')
const MobileNavDrawer = lazyNamed(() => import('@/components/MobileNavDrawer'), 'MobileNavDrawer')
const ToastViewport = lazyNamed(() => import('@/components/ui/toast'), 'ToastViewport')

let preloadedCore = false
function preloadSecondarySurfaces() {
  if (preloadedCore) return
  preloadedCore = true
  void CommandPalette.preload()
  void ChatWorkbenchView.preload()
  void StreamRealtimeView.preload()
  void BuildView.preload()
  void LibraryView.preload()
  void SettingsDialog.preload()
  void GetCodeDialog.preload()
  void ApiKeyDialog.preload()
}

/** True from the first time `open` is true; lets a lazy dialog mount on first use and keep its exit animation. */
function useOpenedOnce(open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}

const SUBMENU_SECTIONS: NavSection[] = ['catalog', 'library']

const AnimatedView = memo(function AnimatedView({ animate, children }: { animate: boolean; children: ReactNode }) {
  const [animateOnMount] = useState(animate)
  const [entering, setEntering] = useState(animate)
  useEffect(() => {
    if (!animateOnMount) return
    const id = window.setTimeout(() => setEntering(false), 900)
    return () => window.clearTimeout(id)
  }, [animateOnMount])
  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col',
        animateOnMount && 'view-enter',
        entering && 'is-entering'
      )}
    >
      {children}
    </div>
  )
})

export default function App() {
  return (
    <SidebarMorphProvider>
      <AppShell />
    </SidebarMorphProvider>
  )
}

function AppShell() {
  const [accent, setAccent] = useState<ThemeAccent>(loadAccent)
  const [density, setDensity] = useState<Density>(() =>
    readStorage(STORAGE_KEY_DENSITY, 'ai-studio-ui:density') === 'compact' ? 'compact' : 'comfortable'
  )
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = readStorage(STORAGE_KEY_THEME, 'ai-studio-ui:theme')
    return saved === 'light' || saved === 'hybrid' || saved === 'dark' ? saved : 'dark'
  })

  const isPhone = useMediaQuery(MEDIA.phone)
  const isCompact = useMediaQuery(MEDIA.compact)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia(MEDIA.compact).matches)
  const sidebarCollapsedRef = useRef(sidebarCollapsed)
  sidebarCollapsedRef.current = sidebarCollapsed
  const morphActions = useSidebarMorphActions()
  const [rightPanelOpen, setRightPanelOpen] = useState(() => !window.matchMedia(MEDIA.compact).matches)
  const overlay = useOverlay()
  const { send: sendOverlay, bind: bindOverlay } = overlay
  const navOpen = overlay.active === 'nav'
  const settingsOpen = overlay.active === 'settings'
  const commandOpen = overlay.active === 'command'
  const codeDialogOpen = overlay.active === 'code'
  const apiKeyDialogOpen = overlay.active === 'apiKey'
  useEffect(() => {
    morphActions?.cancelMorph()
    setSidebarCollapsed(isCompact)
    setRightPanelOpen(!isCompact)
  }, [isCompact, morphActions])
  useEffect(() => {
    if (isPhone) morphActions?.cancelMorph()
    else sendOverlay({ type: 'close', overlay: 'nav' })
  }, [isPhone, morphActions, sendOverlay])

  const [activeSection, setActiveSection] = useState<NavSection>('catalog')
  const [navSection, setNavSection] = useState<NavSection>('catalog')
  const activeSectionRef = useRef<NavSection>(activeSection)
  activeSectionRef.current = activeSection
  const visitedSections = useRef(new Set<NavSection>())
  const isFirstVisit = !visitedSections.current.has(activeSection)
  useEffect(() => {
    visitedSections.current.add(activeSection)
  }, [activeSection])

  const [sidebarMenu, setSidebarMenu] = useState<NavSection | null>(null)
  const [catalogCategory, setCatalogCategory] = useState<CatalogCategory>('All')
  const [libraryCategory, setLibraryCategory] = useState<LibraryCategory>('All')
  const [pendingChatAction, setPendingChatAction] = useState<PendingChatAction | null>(null)
  const chatActionSeqRef = useRef(0)

  const navTimerRef = useRef<number | null>(null)
  const cancelPendingNav = useCallback(() => {
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current)
      navTimerRef.current = null
    }
  }, [])
  useEffect(() => cancelPendingNav, [cancelPendingNav])

  const navigate = useCallback(
    (section: NavSection) => {
      const hasSubmenu = SUBMENU_SECTIONS.includes(section)
      setSidebarMenu(hasSubmenu ? section : null)
      setNavSection(section)
      cancelPendingNav()
      if (section === activeSectionRef.current) return
      if (hasSubmenu) {
        // Keep the entire fast-motion window (0–180ms, ~91% of MORPH_EASE) of the
        // GPU-composited sidebar slide 100% free of heavy <main> teardown/mount
        // work (e.g. unmounting/mounting the 37-card Catalog). Because Sidebar
        // reads `navSection` (already updated above), it never re-renders when
        // `activeSection` commits as the slide settles.
        navTimerRef.current = window.setTimeout(() => {
          navTimerRef.current = null
          startTransition(() => setActiveSection(section))
        }, 180)
      } else {
        startTransition(() => setActiveSection(section))
      }
    },
    [cancelPendingNav]
  )

  const subMenus = useMemo<Partial<Record<NavSection, SidebarSubMenu>>>(
    () => ({
      catalog: {
        title: 'UI Catalog',
        items: CATALOG_SUBNAV,
        activeId: catalogCategory,
        onSelect: (id) => {
          cancelPendingNav()
          setNavSection('catalog')
          setActiveSection('catalog')
          setCatalogCategory(id as CatalogCategory)
          sendOverlay({ type: 'close', overlay: 'nav' })
        },
      },
      library: {
        title: 'My Library',
        items: LIBRARY_SUBNAV.map((item) => ({
          ...item,
          count: LIBRARY_CATEGORY_COUNTS[item.id],
        })),
        activeId: libraryCategory,
        onSelect: (id) => {
          cancelPendingNav()
          setNavSection('library')
          setActiveSection('library')
          setLibraryCategory(id as LibraryCategory)
          sendOverlay({ type: 'close', overlay: 'nav' })
        },
      },
    }),
    [cancelPendingNav, catalogCategory, libraryCategory, sendOverlay]
  )

  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toggleTheme = useCallback(() => setTheme((t) => nextThemeMode(t)), [])
  const selectThemeMode = useCallback((mode: ThemeMode) => setTheme(mode), [])
  const openCommand = useCallback(() => sendOverlay({ type: 'open', overlay: 'command' }), [sendOverlay])

  // Preload secondary views after first pointer/keyboard intent (never during initial paint).
  useEffect(() => {
    const trigger = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(preloadSecondarySurfaces, { timeout: 2000 })
      } else {
        window.setTimeout(preloadSecondarySurfaces, 400)
      }
    }
    window.addEventListener('pointerdown', trigger, { once: true, passive: true })
    window.addEventListener('keydown', trigger, { once: true, passive: true })
    return () => {
      window.removeEventListener('pointerdown', trigger)
      window.removeEventListener('keydown', trigger)
    }
  }, [])

  const notify = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        sendOverlay({ type: 'toggle', overlay: 'command' })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sendOverlay])

  const [apiKey, setApiKey] = useState(() => readStorage(STORAGE_KEY_API, 'ai-studio-ui:gemini-api-key') ?? '')
  const navDrawerOpened = useOpenedOnce(navOpen)
  const codeDialogOpened = useOpenedOnce(codeDialogOpen)
  const apiKeyDialogOpened = useOpenedOnce(apiKeyDialogOpen)
  const settingsOpened = useOpenedOnce(settingsOpen)
  const commandOpened = useOpenedOnce(commandOpen)
  const toastsOpened = useOpenedOnce(toasts.length > 0)

  const appliedPalette = useRef<string | null>(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const palette = `${theme}:${accent}`
    const swapping = appliedPalette.current !== null && appliedPalette.current !== palette
    appliedPalette.current = palette
    if (swapping) root.classList.add('palette-swap')
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('hybrid', theme === 'hybrid')
    root.dataset.accent = accent
    root.dataset.density = density
    if (swapping) {
      void getComputedStyle(root).color
      root.classList.remove('palette-swap')
    }
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (metaTheme) metaTheme.content = THEME_META_COLOR[theme]
    localStorage.setItem(STORAGE_KEY_THEME, theme)
    localStorage.setItem(STORAGE_KEY_ACCENT, accent)
    localStorage.setItem(STORAGE_KEY_DENSITY, density)
  }, [theme, accent, density])

  const handleSaveApiKey = useCallback((key: string) => {
    setApiKey(key)
    if (key) localStorage.setItem(STORAGE_KEY_API, key)
    else localStorage.removeItem(STORAGE_KEY_API)
  }, [])

  const handleNewPrompt = useCallback(() => {
    chatActionSeqRef.current += 1
    setPendingChatAction({ type: 'new', seq: chatActionSeqRef.current })
    navigate('chat')
  }, [navigate])

  const handleLoadSavedPrompt = useCallback(
    (preset: SavedPrompt) => {
      chatActionSeqRef.current += 1
      setPendingChatAction({ type: 'load', preset, seq: chatActionSeqRef.current })
      navigate('chat')
    },
    [navigate]
  )

  const toggleSidebar = useCallback(() => {
    const next = !sidebarCollapsedRef.current
    morphActions?.triggerToggle(next)
    setSidebarCollapsed(next)
  }, [morphActions])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b' && !isPhone) {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isPhone, toggleSidebar])
  const closeNav = useCallback(() => sendOverlay({ type: 'close', overlay: 'nav' }), [sendOverlay])
  const navigateFromDrawer = useCallback(
    (section: NavSection) => {
      navigate(section)
      if (!SUBMENU_SECTIONS.includes(section)) sendOverlay({ type: 'close', overlay: 'nav' })
    },
    [navigate, sendOverlay]
  )
  const closeSidebarMenu = useCallback(() => setSidebarMenu(null), [])
  const openApiKeys = useCallback(() => sendOverlay({ type: 'open', overlay: 'apiKey' }), [sendOverlay])
  const openCodeDialog = useCallback(() => sendOverlay({ type: 'open', overlay: 'code' }), [sendOverlay])
  const openSettings = useCallback(() => sendOverlay({ type: 'open', overlay: 'settings' }), [sendOverlay])
  const selectTheme = useCallback((mode: ThemeMode, nextAccent: ThemeAccent) => {
    setTheme(mode)
    setAccent(nextAccent)
  }, [])
  const openApiKeysFromSettings = openApiKeys

  const commandItems = useMemo<CommandItemSpec[]>(
    () => [
      {
        id: 'nav-catalog',
        group: 'Navigation',
        label: 'Open UI Component Catalog',
        icon: 'widgets',
        onSelect: () => navigate('catalog'),
      },
      {
        id: 'nav-chat',
        group: 'Navigation',
        label: 'Open Chat Playground',
        icon: 'chat_bubble_outline',
        onSelect: () => navigate('chat'),
      },
      {
        id: 'nav-stream',
        group: 'Navigation',
        label: 'Open Stream Realtime',
        icon: 'graphic_eq',
        onSelect: () => navigate('stream'),
      },
      {
        id: 'nav-build',
        group: 'Navigation',
        label: 'Open Build Live Preview',
        icon: 'deployed_code',
        onSelect: () => navigate('build'),
      },
      {
        id: 'nav-library',
        group: 'Navigation',
        label: 'Open My Library',
        icon: 'folder_open',
        onSelect: () => navigate('library'),
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: `Switch to ${THEME_LABELS[nextThemeMode(theme)]} theme`,
        icon: THEME_ICONS[nextThemeMode(theme)],
        shortcut: 'Theme',
        onSelect: () => {
          const next = nextThemeMode(theme)
          setTheme(next)
          notify({ title: `Switched to ${THEME_LABELS[next]} theme` })
        },
      },
      {
        id: 'act-code',
        group: 'Actions',
        label: 'Get SDK code snippet',
        icon: 'code',
        onSelect: openCodeDialog,
      },
      {
        id: 'act-key',
        group: 'Actions',
        label: 'Configure Gemini API key',
        icon: 'key',
        onSelect: openApiKeys,
      },
    ],
    [navigate, notify, openApiKeys, openCodeDialog, theme]
  )

  const isHybrid = theme === 'hybrid'

  return (
    <TooltipProvider>
      <SidebarToggleProvider collapsed={sidebarCollapsed} toggle={toggleSidebar}>
      <div className={cn('app-shell topo flex h-dvh w-screen overflow-hidden bg-surface-dim text-on-surface', isPhone && 'flex-col')}>
        {/* Navigation: rail/sidebar on tablet+desktop, lazy drawer on phones */}
        {isPhone ? (
          navDrawerOpened && (
            <Suspense fallback={null}>
              <MobileNavDrawer
                open={navOpen}
                onOpenChange={bindOverlay.nav}
                onClose={closeNav}
                onSelectSection={navigateFromDrawer}
                activeSection={navSection}
                subMenus={subMenus}
                openMenu={sidebarMenu}
                onCloseMenu={closeSidebarMenu}
                onNewPrompt={handleNewPrompt}
                onOpenApiKeys={openApiKeys}
                hasApiKey={Boolean(apiKey)}
                onOpenSettings={openSettings}
                theme={theme}
                onSelectTheme={selectThemeMode}
              />
            </Suspense>
          )
        ) : (
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebar}
            onSelectSection={navigate}
            activeSection={navSection}
            subMenus={subMenus}
            openMenu={sidebarMenu}
            onCloseMenu={closeSidebarMenu}
            onNewPrompt={handleNewPrompt}
            onOpenApiKeys={openApiKeys}
            hasApiKey={Boolean(apiKey)}
            onOpenSettings={openSettings}
            theme={theme}
            onSelectTheme={selectThemeMode}
          />
        )}

        {/* Phone top app bar */}
        {isPhone && (
          <header className="hybrid-dark flex h-14 shrink-0 items-center gap-1 px-1.5 pt-[env(safe-area-inset-top)] text-on-surface">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              onClick={() => sendOverlay({ type: 'open', overlay: 'nav' })}
              className="h-[44px] w-[44px]"
            >
              <Icon name="menu" size={26} />
            </Button>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <BrandMark className="h-5 w-5 shrink-0 text-primary-ink" />
              <span className="type-display truncate text-[14px] uppercase text-on-surface">
                Protocol<span className="text-on-surface-muted">/</span>APDS
              </span>
            </span>
            <button
              type="button"
              aria-label={`${PROFILE.name}, open settings`}
              onClick={openSettings}
              className="inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full hover:bg-surface-container-high"
            >
              <ProfileAvatar size={32} />
            </button>
          </header>
        )}

        {/* Center Elevated Workspace Sheet (+ docked RunSettingsPanel when in Chat) */}
        {activeSection === 'chat' ? (
          <Suspense fallback={<WorkspaceSheet isPhone={isPhone} isHybrid={isHybrid}>{null}</WorkspaceSheet>}>
            <ChatWorkbenchView
              apiKey={apiKey}
              isPhone={isPhone}
              isHybrid={isHybrid}
              isCompact={isCompact}
              rightPanelOpen={rightPanelOpen}
              onRightPanelOpenChange={setRightPanelOpen}
              onOpenCodeDialog={openCodeDialog}
              onNotify={notify}
              pendingAction={pendingChatAction}
              animate={isFirstVisit}
            />
          </Suspense>
        ) : (
          <WorkspaceSheet isPhone={isPhone} isHybrid={isHybrid}>
            <AnimatedView key={activeSection} animate={isFirstVisit}>
              <Suspense fallback={null}>
                {activeSection === 'catalog' && (
                  <ComponentCatalogView
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    onOpenCommand={openCommand}
                    onNotify={notify}
                    category={catalogCategory}
                    onCategoryChange={setCatalogCategory}
                  />
                )}
                {activeSection === 'stream' && <StreamRealtimeView />}
                {activeSection === 'build' && <BuildView />}
                {activeSection === 'library' && (
                  <LibraryView
                    onSelectPrompt={handleLoadSavedPrompt}
                    category={libraryCategory}
                    onCategoryChange={setLibraryCategory}
                  />
                )}
              </Suspense>
            </AnimatedView>
          </WorkspaceSheet>
        )}

        {/* Modals: each mounts on first open (code-split), then stays for its exit animation. */}
        {codeDialogOpened && (
          <Suspense fallback={null}>
            <GetCodeDialog open={codeDialogOpen} onOpenChange={bindOverlay.code} />
          </Suspense>
        )}

        {settingsOpened && (
          <Suspense fallback={null}>
            <SettingsDialog
              open={settingsOpen}
              onOpenChange={bindOverlay.settings}
              theme={theme}
              accent={accent}
              onSelectTheme={selectTheme}
              density={density}
              onDensityChange={setDensity}
              onOpenApiKeys={openApiKeysFromSettings}
            />
          </Suspense>
        )}

        {apiKeyDialogOpened && (
          <Suspense fallback={null}>
            <ApiKeyDialog
              open={apiKeyDialogOpen}
              onOpenChange={bindOverlay.apiKey}
              apiKey={apiKey}
              onSaveKey={handleSaveApiKey}
            />
          </Suspense>
        )}

        {commandOpened && (
          <Suspense fallback={null}>
            <CommandPalette open={commandOpen} onOpenChange={bindOverlay.command} items={commandItems} />
          </Suspense>
        )}

        {toastsOpened && (
          <Suspense fallback={null}>
            <ToastViewport toasts={toasts} onDismiss={dismissToast} />
          </Suspense>
        )}
      </div>
      </SidebarToggleProvider>
    </TooltipProvider>
  )
}
