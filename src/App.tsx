import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import {
  DEFAULT_RUN_SETTINGS,
  MODELS,
  SAMPLE_ATTACHMENTS,
  SAVED_PROMPTS,
  buildSimulatedResponse,
} from '@/data/presets'
import {
  CATALOG_SUBNAV,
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
import { cn, estimateTokens } from '@/lib/utils'
import { Tooltip, TooltipProvider } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Badge } from '@/components/ui/badge'
import { BrandMark, ProfileAvatar, Sidebar, type SidebarSubMenu } from '@/components/Sidebar'
import { Composer, createInsertText, type ComposerContextValue } from '@/components/ui/composer'
import { PROFILE } from '@/data/profile'
import { Sheet, SheetContent, SheetHiddenTitle } from '@/components/ui/sheet'
import { MEDIA, useMediaQuery } from '@/lib/use-media-query'
import { HudDecor } from '@/components/ui/hud-decor'
import { RunSettingsPanel } from '@/components/RunSettingsPanel'
import { ChatTurn } from '@/components/ChatTurn'
import { ComponentCatalogView } from '@/components/ComponentCatalogView'
import type { CommandItemSpec } from '@/components/ui/command'
import { ToastViewport, type ToastItem } from '@/components/ui/toast'
import { lazyNamed } from '@/lib/lazy'
import type {
  Attachment,
  ChatTurnData,
  NavSection,
  RunSettings,
  SavedPrompt,
} from '@/types/studio'

const STORAGE_KEY_API = 'ai-studio-ui:gemini-api-key'
const STORAGE_KEY_THEME = 'ai-studio-ui:theme'
const STORAGE_KEY_ACCENT = 'ai-studio-ui:accent'
const STORAGE_KEY_DENSITY = 'ai-studio-ui:density'

function loadAccent(): ThemeAccent {
  const saved = localStorage.getItem(STORAGE_KEY_ACCENT)
  return (saved === 'signal' || saved === 'cobalt') && !ARCHIVED_ACCENTS.includes(saved)
    ? saved
    : 'signal'
}

/*
 * Off-first-paint surfaces load on demand and are preloaded when the browser
 * is idle, so navigating or opening a dialog never waits on the network.
 */
const studioViews = () => import('@/components/StudioViews')
const StreamRealtimeView = lazyNamed(studioViews, 'StreamRealtimeView')
const BuildView = lazyNamed(studioViews, 'BuildView')
const LibraryView = lazyNamed(studioViews, 'LibraryView')
const ApiKeyDialog = lazyNamed(studioViews, 'ApiKeyDialog')
const GetCodeDialog = lazyNamed(() => import('@/components/GetCodeDialog'), 'GetCodeDialog')
const SettingsDialog = lazyNamed(() => import('@/components/SettingsDialog'), 'SettingsDialog')
const CommandPalette = lazyNamed(() => import('@/components/ui/command'), 'CommandPalette')
const IDLE_PRELOADS = [StreamRealtimeView, BuildView, LibraryView, ApiKeyDialog, GetCodeDialog, SettingsDialog, CommandPalette]

function preloadWhenIdle() {
  const run = () => IDLE_PRELOADS.forEach((c) => void c.preload())
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 4000 })
  else setTimeout(run, 2000)
}

/** True from the first time `open` is true; lets a lazy dialog mount on first use and keep its exit animation. */
function useOpenedOnce(open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}

const STARTER_CHIPS = [
  'Compare tonal surfaces vs default shadcn borders',
  'Write a fast React streaming component with zero layout thrashing',
  'Why do streaming LLM UIs lag and how do I fix it?',
]

const SUBMENU_SECTIONS: NavSection[] = ['catalog', 'library']

/**
 * Re-mounted per section (via key). Animates only on the first visit to a
 * section this session; revisits render instantly. `animate` is captured at
 * mount so later re-renders can't cut an entrance short.
 */
function AnimatedView({ animate, children }: { animate: boolean; children: ReactNode }) {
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
}

export default function App() {
  const [accent, setAccent] = useState<ThemeAccent>(loadAccent)
  const [density, setDensity] = useState<Density>(() =>
    localStorage.getItem(STORAGE_KEY_DENSITY) === 'compact' ? 'compact' : 'comfortable'
  )
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_THEME)
    return saved === 'light' || saved === 'hybrid' || saved === 'dark' ? saved : 'dark'
  })

  // Responsive shell: phone = top bar + nav drawer; compact (tablets, 4:3,
  // foldables) = icon rail + Run settings as an overlay sheet.
  const isPhone = useMediaQuery(MEDIA.phone)
  const isCompact = useMediaQuery(MEDIA.compact)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia(MEDIA.compact).matches)
  const [rightPanelOpen, setRightPanelOpen] = useState(() => !window.matchMedia(MEDIA.compact).matches)
  const [navOpen, setNavOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  useEffect(() => {
    setSidebarCollapsed(isCompact)
    setRightPanelOpen(!isCompact)
  }, [isCompact])
  useEffect(() => {
    if (!isPhone) setNavOpen(false)
  }, [isPhone])
  const [activeSection, setActiveSection] = useState<NavSection>('catalog')
  const visitedSections = useRef(new Set<NavSection>())
  const isFirstVisit = !visitedSections.current.has(activeSection)
  useEffect(() => {
    visitedSections.current.add(activeSection)
  }, [activeSection])
  const [sidebarMenu, setSidebarMenu] = useState<NavSection | null>(null)
  const [catalogCategory, setCatalogCategory] = useState<CatalogCategory>('All')
  const [libraryCategory, setLibraryCategory] = useState<LibraryCategory>('All')

  /** Navigate to a section; sections with a sub-menu slide the sidebar into it. */
  const navigate = useCallback((section: NavSection) => {
    setActiveSection(section)
    setSidebarMenu(SUBMENU_SECTIONS.includes(section) ? section : null)
  }, [])

  const subMenus = useMemo<Partial<Record<NavSection, SidebarSubMenu>>>(
    () => ({
      catalog: {
        title: 'UI Catalog',
        items: CATALOG_SUBNAV,
        activeId: catalogCategory,
        onSelect: (id) => {
          setActiveSection('catalog')
          setCatalogCategory(id as CatalogCategory)
          setNavOpen(false)
        },
      },
      library: {
        title: 'My Library',
        items: LIBRARY_SUBNAV.map((item) => ({
          ...item,
          count:
            item.id === 'All'
              ? SAVED_PROMPTS.length
              : SAVED_PROMPTS.filter((p) => p.category === item.id).length,
        })),
        activeId: libraryCategory,
        onSelect: (id) => {
          setActiveSection('library')
          setLibraryCategory(id as LibraryCategory)
          setNavOpen(false)
        },
      },
    }),
    [catalogCategory, libraryCategory]
  )
  const [commandOpen, setCommandOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toggleTheme = useCallback(() => setTheme((t) => nextThemeMode(t)), [])
  const selectThemeMode = useCallback((mode: ThemeMode) => setTheme(mode), [])
  const openCommand = useCallback(() => setCommandOpen(true), [])
  useEffect(preloadWhenIdle, [])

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

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const [promptTitle, setPromptTitle] = useState(SAVED_PROMPTS[0].title)
  const [editingTitle, setEditingTitle] = useState(false)
  const [systemInstruction, setSystemInstruction] = useState(SAVED_PROMPTS[0].systemInstruction)
  const [systemExpanded, setSystemExpanded] = useState(false)

  const [turns, setTurns] = useState<ChatTurnData[]>(SAVED_PROMPTS[0].turns)
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [settings, setSettings] = useState<RunSettings>(DEFAULT_RUN_SETTINGS)
  const [isGenerating, setIsGenerating] = useState(false)

  const [codeDialogOpen, setCodeDialogOpen] = useState(false)
  const [apiKeyDialogOpen, setApiKeyDialogOpen] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(STORAGE_KEY_API) ?? '')
  const codeDialogOpened = useOpenedOnce(codeDialogOpen)
  const apiKeyDialogOpened = useOpenedOnce(apiKeyDialogOpen)
  const settingsOpened = useOpenedOnce(settingsOpen)
  const commandOpened = useOpenedOnce(commandOpen)

  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('hybrid', theme === 'hybrid')
    root.dataset.accent = accent
    root.dataset.density = density
    localStorage.setItem(STORAGE_KEY_THEME, theme)
    localStorage.setItem(STORAGE_KEY_ACCENT, accent)
    localStorage.setItem(STORAGE_KEY_DENSITY, density)
  }, [theme, accent, density])

  const handleSaveApiKey = useCallback((key: string) => {
    setApiKey(key)
    if (key) {
      localStorage.setItem(STORAGE_KEY_API, key)
    } else {
      localStorage.removeItem(STORAGE_KEY_API)
    }
  }, [])

  // Live token calculation across system instruction + all turns + composer
  const totalTokens = useMemo(() => {
    let sum = estimateTokens(systemInstruction) + estimateTokens(input)
    for (const att of attachments) sum += att.tokens
    for (const t of turns) {
      sum += estimateTokens(t.content)
      if (t.thoughts) sum += estimateTokens(t.thoughts)
      if (t.attachments) {
        for (const a of t.attachments) sum += a.tokens
      }
    }
    return sum
  }, [attachments, input, systemInstruction, turns])

  const updateSettings = useCallback((patch: Partial<RunSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsGenerating(false)
    setTurns((prev) =>
      prev.map((t) => (t.isStreaming ? { ...t, isStreaming: false, isThinking: false } : t))
    )
  }, [])

  const streamModelResponse = useCallback(
    async (conversationHistory: ChatTurnData[], userPromptText: string) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setIsGenerating(true)

      const modelTurnId = `model-${Date.now()}`
      const startedAt = performance.now()
      const activeModel = MODELS.find((m) => m.id === settings.modelId) ?? MODELS[0]
      const showThinking = settings.thinkingEnabled && activeModel.supportsThinking

      setTurns([
        ...conversationHistory,
        {
          id: modelTurnId,
          role: 'model',
          modelId: settings.modelId,
          content: '',
          thoughts: showThinking ? '' : undefined,
          isStreaming: true,
          isThinking: showThinking,
        },
      ])

      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      })

      // Live Gemini REST API streaming when the user provides their own API key
      if (apiKey) {
        try {
          const contents = conversationHistory.map((t) => ({
            role: t.role === 'model' ? 'model' : 'user',
            parts: [{ text: t.content }],
          }))

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
              settings.modelId
            )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                contents,
                ...(systemInstruction.trim()
                  ? { systemInstruction: { parts: [{ text: systemInstruction.trim() }] } }
                  : {}),
                generationConfig: {
                  temperature: settings.temperature,
                  topP: settings.topP,
                  maxOutputTokens: settings.maxOutputTokens,
                  ...(settings.structuredOutput ? { responseMimeType: 'application/json' } : {}),
                  ...(settings.stopSequences.length
                    ? { stopSequences: settings.stopSequences }
                    : {}),
                },
              }),
            }
          )

          if (!res.ok || !res.body) {
            const errText = await res.text()
            throw new Error(`API ${res.status}: ${errText.slice(0, 200)}`)
          }

          const reader = res.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          let accumulated = ''

          while (!controller.signal.aborted) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            const frames = buffer.split('\n\n')
            buffer = frames.pop() ?? ''

            for (const frame of frames) {
              const dataLine = frame
                .split('\n')
                .filter((l) => l.startsWith('data:'))
                .map((l) => l.slice(5).trim())
                .join('')
              if (!dataLine) continue
              try {
                const parsed = JSON.parse(dataLine)
                const chunkText =
                  parsed?.candidates?.[0]?.content?.parts
                    ?.map((p: { text?: string }) => p.text ?? '')
                    .join('') ?? ''
                if (chunkText) {
                  accumulated += chunkText
                  setTurns((prev) =>
                    prev.map((t) =>
                      t.id === modelTurnId
                        ? { ...t, content: accumulated, isThinking: false }
                        : t
                    )
                  )
                }
              } catch {
                // Ignore partial SSE JSON frames
              }
            }
          }

          const latencyMs = Math.round(performance.now() - startedAt)
          setTurns((prev) =>
            prev.map((t) =>
              t.id === modelTurnId
                ? { ...t, isStreaming: false, isThinking: false, latencyMs }
                : t
            )
          )
          setIsGenerating(false)
          return
        } catch (err) {
          if (controller.signal.aborted) return
          const message = err instanceof Error ? err.message : 'Request failed'
          setTurns((prev) =>
            prev.map((t) =>
              t.id === modelTurnId
                ? {
                    ...t,
                    isStreaming: false,
                    isThinking: false,
                    content: `> **Gemini API Error:** ${message}\n\nCheck your API key in **Get API key**, or remove it to switch back to the built-in local simulator.`,
                  }
                : t
            )
          )
          setIsGenerating(false)
          return
        }
      }

      // Built-in zero-latency streaming simulator
      const { thoughts, content } = buildSimulatedResponse(
        userPromptText,
        settings,
        systemInstruction
      )

      const sleep = (ms: number) =>
        new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(resolve, ms)
          controller.signal.addEventListener('abort', () => {
            window.clearTimeout(timer)
            reject(new DOMException('Aborted', 'AbortError'))
          })
        })

      try {
        let thinkingMs = 0
        if (showThinking) {
          const thoughtStart = performance.now()
          const thoughtTokens = thoughts.split(/(\s+)/)
          let accThought = ''
          for (let i = 0; i < thoughtTokens.length; i += 3) {
            accThought += thoughtTokens.slice(i, i + 3).join('')
            setTurns((prev) =>
              prev.map((t) => (t.id === modelTurnId ? { ...t, thoughts: accThought } : t))
            )
            await sleep(22)
          }
          thinkingMs = Math.round(performance.now() - thoughtStart)
          setTurns((prev) =>
            prev.map((t) =>
              t.id === modelTurnId ? { ...t, isThinking: false, thinkingMs } : t
            )
          )
        }

        const speedChunk =
          settings.modelId === 'gemini-2.5-flash-lite'
            ? 6
            : settings.modelId === 'gemini-2.5-flash'
              ? 4
              : 3
        const contentTokens = content.split(/(\s+)/)
        let accContent = ''
        for (let i = 0; i < contentTokens.length; i += speedChunk) {
          accContent += contentTokens.slice(i, i + speedChunk).join('')
          setTurns((prev) =>
            prev.map((t) => (t.id === modelTurnId ? { ...t, content: accContent } : t))
          )
          await sleep(18)
        }

        const latencyMs = Math.round(performance.now() - startedAt)
        setTurns((prev) =>
          prev.map((t) =>
            t.id === modelTurnId
              ? { ...t, isStreaming: false, isThinking: false, latencyMs, thinkingMs }
              : t
          )
        )
      } catch {
        // Aborted cleanly by Stop button
      } finally {
        setIsGenerating(false)
      }
    },
    [apiKey, settings, systemInstruction]
  )

  const handleRun = useCallback(
    (overrideText?: string) => {
      const promptText = (overrideText ?? input).trim()
      if (!promptText || isGenerating) return

      const attachmentContext = attachments.length
        ? `\n\n${attachments.map((a) => `[Attached: ${a.name}]\n${a.preview}`).join('\n\n')}`
        : ''

      const userTurn: ChatTurnData = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: promptText,
        attachments: attachments.length ? [...attachments] : undefined,
      }

      const nextHistory = [...turns, userTurn]
      if (!overrideText) setInput('')
      setAttachments([])
      if (textareaRef.current) textareaRef.current.style.height = 'auto'

      void streamModelResponse(nextHistory, promptText + attachmentContext)
    },
    [attachments, input, isGenerating, streamModelResponse, turns]
  )

  const handleEditTurn = useCallback((id: string, newContent: string) => {
    setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, content: newContent } : t)))
  }, [])

  const handleDeleteTurn = useCallback((id: string) => {
    setTurns((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const handleRerunFromTurn = useCallback(
    (id: string) => {
      if (isGenerating) return
      const idx = turns.findIndex((t) => t.id === id)
      if (idx === -1) return
      const target = turns[idx]

      if (target.role === 'user') {
        const sliced = turns.slice(0, idx + 1)
        void streamModelResponse(sliced, target.content)
      } else {
        // Regenerate from the user turn immediately preceding this model turn
        const prevUserIdx = [...turns.slice(0, idx)]
          .reverse()
          .findIndex((t) => t.role === 'user')
        if (prevUserIdx === -1) return
        const actualUserIdx = idx - 1 - prevUserIdx
        const sliced = turns.slice(0, actualUserIdx + 1)
        void streamModelResponse(sliced, turns[actualUserIdx].content)
      }
    },
    [isGenerating, streamModelResponse, turns]
  )

  const inputRefValue = useRef(input)
  inputRefValue.current = input

  const handleDropFiles = useCallback(
    (files: File[]) => {
      files.forEach((file) => {
        const type: Attachment['type'] = /\.(ts|tsx|js|jsx|py|rs|go|css|html)$/i.test(file.name)
          ? 'code'
          : /\.json$/i.test(file.name)
            ? 'json'
            : 'text'
        const att: Attachment = {
          id: `file-${file.name}-${file.size}`,
          name: file.name,
          type,
          tokens: Math.max(24, Math.round(file.size / 4)),
          preview: `Attached file (${file.size.toLocaleString()} bytes)`,
        }
        setAttachments((prev) => (prev.some((a) => a.id === att.id) ? prev : [...prev, att]))
      })
      notify({ title: `Attached ${files.length === 1 ? files[0].name : `${files.length} files`}`, variant: 'default' })
    },
    [notify]
  )

  const workbenchComposer = useMemo<ComposerContextValue>(
    () => ({
      state: {
        value: input,
        submitting: isGenerating,
        attachments: attachments.map((att) => ({
          id: att.id,
          name: att.name,
          variant: 'tonal',
          icon: att.type === 'code' ? 'code' : att.type === 'json' ? 'data_object' : 'description',
        })),
      },
      actions: {
        setValue: setInput,
        submit: () => handleRun(),
        stop: stopGeneration,
        removeAttachment: (id) => setAttachments((prev) => prev.filter((a) => a.id !== id)),
        insertText: createInsertText(() => inputRefValue.current, setInput, textareaRef),
      },
      meta: { inputRef: textareaRef },
    }),
    [attachments, handleRun, input, isGenerating, stopGeneration]
  )

  const handleNewPrompt = useCallback(() => {
    stopGeneration()
    navigate('chat')
    setPromptTitle('Untitled prompt')
    setSystemInstruction('')
    setSystemExpanded(false)
    setTurns([])
    setAttachments([])
    setInput('')
    textareaRef.current?.focus()
  }, [navigate, stopGeneration])

  const handleLoadSavedPrompt = useCallback(
    (preset: SavedPrompt) => {
      stopGeneration()
      navigate('chat')
      setPromptTitle(preset.title)
      setSystemInstruction(preset.systemInstruction)
      setSystemExpanded(false)
      setTurns(preset.turns)
      setAttachments([])
      if (preset.settingsPatch) {
        setSettings((prev) => ({ ...prev, ...preset.settingsPatch }))
      }
    },
    [navigate, stopGeneration]
  )

  const handleAddAttachment = useCallback((sample: Attachment) => {
    setAttachments((prev) => (prev.some((a) => a.id === sample.id) ? prev : [...prev, sample]))
  }, [])

  // Stable handlers so memoized chrome (sidebar, run settings) skips keystroke re-renders.
  const toggleSidebar = useCallback(() => setSidebarCollapsed((c) => !c), [])
  const closeNav = useCallback(() => setNavOpen(false), [])
  const navigateFromDrawer = useCallback(
    (section: NavSection) => {
      navigate(section)
      if (!SUBMENU_SECTIONS.includes(section)) setNavOpen(false)
    },
    [navigate]
  )
  const closeSidebarMenu = useCallback(() => setSidebarMenu(null), [])
  const openApiKeys = useCallback(() => setApiKeyDialogOpen(true), [])
  const openSettings = useCallback(() => {
    setNavOpen(false)
    setSettingsOpen(true)
  }, [])
  const resetSettings = useCallback(() => setSettings(DEFAULT_RUN_SETTINGS), [])
  const selectTheme = useCallback((mode: ThemeMode, nextAccent: ThemeAccent) => {
    setTheme(mode)
    setAccent(nextAccent)
  }, [])
  const openApiKeysFromSettings = useCallback(() => {
    setSettingsOpen(false)
    setApiKeyDialogOpen(true)
  }, [])
  const closeRightPanel = useCallback(() => setRightPanelOpen(false), [])

  /*
   * Chat chrome that doesn't depend on the draft. The workbench re-renders on
   * every keystroke (it owns the composer state), so these elements are
   * memoized to keep typing from re-rendering tooltips, menus and badges.
   */
  const chatHeader = useMemo(
    // Top Prompt Toolbar
    () => (
      <header className="view-header flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-outline-variant px-4">
        <div className="flex min-w-0 items-center gap-2">
          {editingTitle ? (
            <input
              value={promptTitle}
              onChange={(e) => setPromptTitle(e.target.value)}
              onBlur={() => setEditingTitle(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') setEditingTitle(false)
              }}
              autoFocus
              className="h-8 w-64 rounded-xl bg-surface-container-high px-2.5 text-[14.5px] font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary-ink"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[14.5px] font-medium text-on-surface transition-colors duration-100 hover:bg-surface-container-high"
            >
              <span className="truncate">{promptTitle || 'Untitled prompt'}</span>
              <Icon name="edit" size={14} className="text-on-surface-muted" />
            </button>
          )}

          <Tooltip content={apiKey ? 'Connected to live Gemini API' : 'Zero-latency local simulator'}>
            <span className="hidden items-center gap-1 rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] text-on-surface-variant sm:inline-flex">
              <Icon
                name={apiKey ? 'bolt' : 'cloud_done'}
                size={14}
                className={apiKey ? 'text-tertiary' : 'text-on-surface-muted'}
              />
              <span>{apiKey ? 'Live API' : 'Local demo'}</span>
            </span>
          </Tooltip>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="tonal" size="sm" onClick={() => setCodeDialogOpen(true)}>
            <Icon name="code" size={16} />
            <span>Get code</span>
          </Button>

          <Tooltip content="Clear conversation">
            <Button
              variant="ghost"
              size="icon"
              disabled={turns.length === 0 || isGenerating}
              onClick={() => setTurns([])}
              aria-label="Clear conversation"
            >
              <Icon name="delete_sweep" size={18} />
            </Button>
          </Tooltip>

          <Tooltip content={rightPanelOpen ? 'Hide run settings' : 'Show run settings'}>
            <Button
              variant={rightPanelOpen ? 'surface' : 'ghost'}
              size="icon"
              onClick={() => setRightPanelOpen((o) => !o)}
              aria-label="Toggle run settings"
            >
              <Icon name="tune" size={18} />
            </Button>
          </Tooltip>
        </div>
      </header>
    ),
    [apiKey, editingTitle, isGenerating, promptTitle, rightPanelOpen, turns.length]
  )

  const systemInstructionsBar = useMemo(
    // Collapsible System Instructions Bar
    () => (
      <div className="shrink-0 border-b border-outline-variant bg-surface-container-low px-4 py-2">
        <div className="mx-auto max-w-[820px]">
          <button
            type="button"
            onClick={() => setSystemExpanded((e) => !e)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Icon name="tune" size={15} className="text-on-surface-variant" />
              <span className="shrink-0 text-xs font-medium text-on-surface-variant">
                System Instructions
              </span>
              {!systemExpanded && systemInstruction && (
                <span className="truncate text-xs text-on-surface-muted">
                  — {systemInstruction}
                </span>
              )}
            </div>
            <Icon
              name="expand_more"
              size={17}
              className={cn(
                'text-on-surface-variant transition-transform duration-150',
                systemExpanded && 'rotate-180'
              )}
            />
          </button>

          {systemExpanded && (
            <textarea
              value={systemInstruction}
              onChange={(e) => setSystemInstruction(e.target.value)}
              rows={3}
              placeholder="Optional tone and style instructions for the model..."
              className="mt-2 w-full resize-none rounded-2xl bg-surface-container-high px-3.5 py-2.5 text-[13px] leading-relaxed text-on-surface placeholder:text-on-surface-muted outline-none focus:ring-2 focus:ring-primary-ink"
            />
          )}
        </div>
      </div>
    ),
    [systemExpanded, systemInstruction]
  )

  const composerActions = useMemo(
    () => (
      <Composer.Actions>
        <DropdownMenu.Root>
          <Tooltip content="Attach sample context">
            <DropdownMenu.Trigger asChild>
              <Button variant="ghost" size="icon" aria-label="Attach file">
                <Icon name="add_circle" size={20} />
              </Button>
            </DropdownMenu.Trigger>
          </Tooltip>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="top"
              align="start"
              sideOffset={8}
              className="z-50 min-w-[220px] rounded-2xl bg-surface-container-high p-1.5 text-on-surface shadow-xl ring-1 ring-outline-variant"
            >
              <div className="px-2.5 py-1 text-[11px] font-medium text-on-surface-muted">
                Attach sample file
              </div>
              {SAMPLE_ATTACHMENTS.map((sample) => (
                <DropdownMenu.Item
                  key={sample.id}
                  onSelect={() => handleAddAttachment(sample)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-[13px] outline-none hover:bg-surface-container-highest focus:bg-surface-container-highest"
                >
                  <span className="flex items-center gap-2">
                    <Icon
                      name={
                        sample.type === 'code'
                          ? 'code'
                          : sample.type === 'json'
                            ? 'data_object'
                            : 'description'
                      }
                      size={16}
                      className="text-primary-ink"
                    />
                    {sample.name}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-muted">
                    {sample.tokens}t
                  </span>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {settings.structuredOutput && (
          <Badge variant="tonal">
            <Icon name="data_object" size={13} />
            JSON mode
          </Badge>
        )}
        {settings.googleSearch && (
          <Badge variant="surface">
            <Icon name="travel_explore" size={13} />
            Search
          </Badge>
        )}
      </Composer.Actions>
    ),
    [handleAddAttachment, settings.googleSearch, settings.structuredOutput]
  )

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
        onSelect: () => setCodeDialogOpen(true),
      },
      {
        id: 'act-key',
        group: 'Actions',
        label: 'Configure Gemini API key',
        icon: 'key',
        onSelect: () => setApiKeyDialogOpen(true),
      },
    ],
    [navigate, notify, theme]
  )

  return (
    <TooltipProvider>
      <div className={cn('app-shell topo flex h-dvh w-screen overflow-hidden bg-surface-dim text-on-surface', isPhone && 'flex-col')}>
        {/* Navigation: rail/sidebar on tablet+desktop, drawer on phones */}
        {isPhone ? (
          <Sheet open={navOpen} onOpenChange={setNavOpen}>
            <SheetContent side="left" hideClose className="hybrid-dark w-[min(86vw,300px)] overflow-hidden rounded-r-3xl bg-surface-dim text-on-surface">
              <SheetHiddenTitle>Navigation</SheetHiddenTitle>
              <Sidebar
                collapsed={false}
                onToggleCollapse={closeNav}
                onSelectSection={navigateFromDrawer}
                inDrawer
                activeSection={activeSection}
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
            </SheetContent>
          </Sheet>
        ) : (
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebar}
            onSelectSection={navigate}
            activeSection={activeSection}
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
            <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setNavOpen(true)} className="h-[44px] w-[44px]">
              <Icon name="menu" size={26} />
            </Button>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <BrandMark className="h-5 w-5 shrink-0 text-primary-ink" />
              <span className="type-display truncate text-[14px] uppercase text-on-surface">
                Tonal<span className="text-on-surface-muted">/</span>Studio
              </span>
            </span>
            <button
              type="button"
              aria-label={`${PROFILE.name}, open settings`}
              onClick={() => setSettingsOpen(true)}
              className="inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full hover:bg-surface-container-high"
            >
              <ProfileAvatar size={32} />
            </button>
          </header>
        )}

        {/* Center Elevated Workspace Sheet */}
        <main
          className={cn(
            'hybrid-workspace flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface',
            theme !== 'hybrid' && 'ring-1 ring-outline-variant',
            isPhone ? 'rounded-t-3xl pb-[env(safe-area-inset-bottom)]' : 'my-2 mr-2 rounded-3xl'
          )}
        >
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
                prompts={SAVED_PROMPTS}
                onSelectPrompt={handleLoadSavedPrompt}
                category={libraryCategory}
                onCategoryChange={setLibraryCategory}
              />
            )}

            {activeSection === 'chat' && (
              <div className="flex h-full min-h-0 flex-col">
                {chatHeader}

                {systemInstructionsBar}

                {/* Scrollable Conversation Area */}
                <div className="flex-1 overflow-y-auto px-4 py-5">
                  <div className="stagger mx-auto flex max-w-[820px] flex-col gap-3">
                    {turns.length === 0 ? (
                      <div className="topo-fade flex flex-col items-center justify-center rounded-3xl py-20 text-center [--topo-origin:50%_45%] [--topo-size:720px]">
                      <HudDecor className="absolute left-1/2 top-1/2 -z-1 w-[640px] max-w-none -translate-x-1/2 -translate-y-1/2 text-on-surface-muted/25" />
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container">
                          <BrandMark className="h-6 w-6" />
                        </div>
                        <h1 className="type-display text-[26px] text-on-surface">
                          What do you want to build?
                        </h1>
                        <p className="mt-1.5 max-w-md text-[13.5px] text-on-surface-variant">
                          A React + Tailwind + Radix prompt workbench built on calm tonal surfaces.
                          Try a prompt below or tweak run settings on the right.
                        </p>

                        <div className="mt-6 flex flex-wrap justify-center gap-2">
                          {STARTER_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => handleRun(chip)}
                              className="cursor-pointer rounded-full bg-surface-container-high px-4 py-2 text-[13px] text-on-surface transition-colors duration-100 hover:bg-surface-container-highest"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      turns.map((turn) => (
                        <ChatTurn
                          key={turn.id}
                          turn={turn}
                          onEdit={handleEditTurn}
                          onDelete={handleDeleteTurn}
                          onRerun={handleRerunFromTurn}
                          disabled={isGenerating}
                        />
                      ))
                    )}
                    <div ref={bottomRef} />
                  </div>
                </div>

                {/* Floating Pill Prompt Composer (composed from ui/composer.tsx) */}
                <div className="shrink-0 px-4 pb-4 pt-2">
                  <div className="mx-auto max-w-[820px]">
                    <Composer.Provider {...workbenchComposer}>
                      <Composer.DropZone onFilesDrop={handleDropFiles}>
                        <Composer.Frame>
                          <Composer.Attachments label="Attachments" max={4} />
                          <Composer.Input placeholder="Start typing a prompt..." />

                          <Composer.Footer>
                            {composerActions}

                            <div className="flex items-center gap-2.5">
                              <Composer.ShortcutHint />
                              <Composer.Submit>Run</Composer.Submit>
                            </div>
                          </Composer.Footer>
                        </Composer.Frame>
                      </Composer.DropZone>
                    </Composer.Provider>
                  </div>
                </div>
              </div>
            )}
            </Suspense>
          </AnimatedView>
        </main>

        {/* Right Run Settings Inspector */}
        {activeSection === 'chat' && rightPanelOpen && !isCompact && (
          <RunSettingsPanel
            settings={settings}
            onChange={updateSettings}
            onReset={resetSettings}
            totalTokens={totalTokens}
          />
        )}
        {isCompact && (
          <Sheet open={activeSection === 'chat' && rightPanelOpen} onOpenChange={setRightPanelOpen}>
            <SheetContent side="right" hideClose className="hybrid-dark w-[min(92vw,360px)] bg-surface-dim text-on-surface">
              <SheetHiddenTitle>Run settings</SheetHiddenTitle>
              <RunSettingsPanel
                variant="sheet"
                settings={settings}
                onChange={updateSettings}
                onReset={resetSettings}
                totalTokens={totalTokens}
                onClose={closeRightPanel}
              />
            </SheetContent>
          </Sheet>
        )}

        {/* Modals: each mounts on first open (code-split), then stays for its exit animation. */}
        {codeDialogOpened && (
          <Suspense fallback={null}>
            <GetCodeDialog
              open={codeDialogOpen}
              onOpenChange={setCodeDialogOpen}
              settings={settings}
              systemInstruction={systemInstruction}
              turns={turns}
            />
          </Suspense>
        )}

        {settingsOpened && (
          <Suspense fallback={null}>
            <SettingsDialog
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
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
              onOpenChange={setApiKeyDialogOpen}
              apiKey={apiKey}
              onSaveKey={handleSaveApiKey}
            />
          </Suspense>
        )}

        {commandOpened && (
          <Suspense fallback={null}>
            <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} items={commandItems} />
          </Suspense>
        )}

        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </div>
    </TooltipProvider>
  )
}
