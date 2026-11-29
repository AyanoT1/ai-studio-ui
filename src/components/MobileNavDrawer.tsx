import { Sheet, SheetContent, SheetHiddenTitle } from '@/components/ui/sheet'
import { Sidebar, type SidebarSubMenu } from '@/components/Sidebar'
import type { NavSection } from '@/types/studio'
import type { ThemeMode } from '@/data/theme'

interface MobileNavDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onClose: () => void
  onSelectSection: (section: NavSection) => void
  activeSection: NavSection
  subMenus: Partial<Record<NavSection, SidebarSubMenu>>
  openMenu: NavSection | null
  onCloseMenu: () => void
  onNewPrompt: () => void
  onOpenApiKeys: () => void
  hasApiKey: boolean
  onOpenSettings: () => void
  theme: ThemeMode
  onSelectTheme: (mode: ThemeMode) => void
}

export function MobileNavDrawer({
  open,
  onOpenChange,
  onClose,
  onSelectSection,
  activeSection,
  subMenus,
  openMenu,
  onCloseMenu,
  onNewPrompt,
  onOpenApiKeys,
  hasApiKey,
  onOpenSettings,
  theme,
  onSelectTheme,
}: MobileNavDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" hideClose className="hybrid-dark w-[min(86vw,300px)] overflow-hidden rounded-r-3xl bg-surface-dim text-on-surface">
        <SheetHiddenTitle>Navigation</SheetHiddenTitle>
        <Sidebar
          collapsed={false}
          onToggleCollapse={onClose}
          onSelectSection={onSelectSection}
          inDrawer
          activeSection={activeSection}
          subMenus={subMenus}
          openMenu={openMenu}
          onCloseMenu={onCloseMenu}
          onNewPrompt={onNewPrompt}
          onOpenApiKeys={onOpenApiKeys}
          hasApiKey={hasApiKey}
          onOpenSettings={onOpenSettings}
          theme={theme}
          onSelectTheme={onSelectTheme}
        />
      </SheetContent>
    </Sheet>
  )
}
