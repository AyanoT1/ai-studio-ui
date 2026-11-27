import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Tooltip } from '@/components/ui/tooltip'
import type { NavSection } from '@/types/studio'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
  onNewPrompt: () => void
  onOpenApiKeys: () => void
  hasApiKey: boolean
  theme: 'dark' | 'light'
  onToggleTheme: () => void
}

const NAV_ITEMS: Array<{
  id: NavSection
  label: string
  icon: string
  badge?: string
}> = [
  { id: 'catalog', label: 'UI Catalog', icon: 'widgets', badge: '28' },
  { id: 'chat', label: 'Chat', icon: 'chat_bubble_outline' },
  { id: 'stream', label: 'Stream', icon: 'graphic_eq', badge: 'Live' },
  { id: 'build', label: 'Build', icon: 'deployed_code' },
  { id: 'library', label: 'My Library', icon: 'folder_open' },
]

export function Sidebar({
  collapsed,
  onToggleCollapse,
  activeSection,
  onSelectSection,
  onNewPrompt,
  onOpenApiKeys,
  hasApiKey,
  theme,
  onToggleTheme,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        'flex h-full shrink-0 flex-col bg-surface-dim px-2.5 py-2.5 transition-[width] duration-150 select-none',
        collapsed ? 'w-[64px]' : 'w-[232px]'
      )}
    >
      {/* Top brand + collapse toggle */}
      <div className={cn('mb-3 flex items-center', collapsed ? 'justify-center' : 'justify-between px-1.5')}>
        {!collapsed && (
          <button
            type="button"
            onClick={() => onSelectSection('chat')}
            className="flex cursor-pointer items-center gap-2 rounded-full py-1 pr-2 text-left focus:outline-none"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-primary" fill="currentColor">
              <path d="M12 2c.7 4.9 4.9 9.1 9.8 9.8-4.9.7-9.1 4.9-9.8 9.8-.7-4.9-4.9-9.1-9.8-9.8C7.1 11.1 11.3 6.9 12 2z" />
            </svg>
            <span className="text-[15px] font-medium tracking-[-0.015em] text-on-surface">
              AI Studio <span className="font-normal text-on-surface-variant">UI</span>
            </span>
          </button>
        )}

        <Tooltip content={collapsed ? 'Expand navigation' : 'Collapse navigation'} side="right">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
          >
            <Icon name={collapsed ? 'dock_to_right' : 'dock_to_left'} size={18} />
          </button>
        </Tooltip>
      </div>

      {/* Primary Pill CTA */}
      <div className="mb-3">
        <Tooltip content="Create new prompt" side="right">
          <button
            type="button"
            onClick={onNewPrompt}
            className={cn(
              'flex h-10 w-full cursor-pointer items-center rounded-full bg-primary-container text-[13.5px] font-medium text-on-primary-container transition-colors duration-100 hover:bg-primary/20',
              collapsed ? 'justify-center px-0' : 'gap-2.5 px-4'
            )}
          >
            <Icon name="add" size={20} />
            {!collapsed && <span>Create prompt</span>}
          </button>
        </Tooltip>
      </div>

      {/* Main Nav Items */}
      <nav className="flex flex-1 flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id
          const btn = (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={cn(
                'flex h-9 w-full cursor-pointer items-center rounded-full text-[13.5px] font-medium transition-colors duration-100',
                collapsed ? 'justify-center px-0' : 'gap-3 px-3.5',
                active
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              )}
            >
              <Icon
                name={item.icon}
                size={19}
                filled={active}
                className={active ? 'text-primary' : undefined}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge && (
                    <span className="rounded-full bg-tertiary-container px-2 py-0.5 text-[10px] font-medium text-on-tertiary-container">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          )

          return collapsed ? (
            <Tooltip key={item.id} content={item.label} side="right">
              {btn}
            </Tooltip>
          ) : (
            btn
          )
        })}

        <div className="my-2.5 h-px bg-outline-variant/70" />

        {/* API Key shortcut */}
        <Tooltip content={hasApiKey ? 'Gemini API Key connected' : 'Get / set API key'} side="right">
          <button
            type="button"
            onClick={onOpenApiKeys}
            className={cn(
              'flex h-9 w-full cursor-pointer items-center rounded-full text-[13.5px] font-medium text-on-surface-variant transition-colors duration-100 hover:bg-surface-container hover:text-on-surface',
              collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
            )}
          >
            <Icon
              name="key"
              size={19}
              className={hasApiKey ? 'text-tertiary' : undefined}
            />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Get API key</span>
                {hasApiKey && (
                  <span className="h-2 w-2 rounded-full bg-tertiary" title="Live API enabled" />
                )}
              </>
            )}
          </button>
        </Tooltip>
      </nav>

      {/* Bottom utilities */}
      <div className="mt-auto flex flex-col gap-0.5 pt-2">
        <Tooltip content={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} side="right">
          <button
            type="button"
            onClick={onToggleTheme}
            className={cn(
              'flex h-9 w-full cursor-pointer items-center rounded-full text-[13px] font-medium text-on-surface-variant transition-colors duration-100 hover:bg-surface-container hover:text-on-surface',
              collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
            )}
          >
            <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={18} />
            {!collapsed && <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>}
          </button>
        </Tooltip>

        <Tooltip content="View source on GitHub" side="right">
          <a
            href="https://github.com/AyanoT1/ai-studio-ui"
            target="_blank"
            rel="noreferrer"
            className={cn(
              'flex h-9 w-full items-center rounded-full text-[13px] font-medium text-on-surface-variant transition-colors duration-100 hover:bg-surface-container hover:text-on-surface',
              collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
            )}
          >
            <Icon name="code" size={18} />
            {!collapsed && <span>GitHub repo</span>}
          </a>
        </Tooltip>
      </div>
    </aside>
  )
}
