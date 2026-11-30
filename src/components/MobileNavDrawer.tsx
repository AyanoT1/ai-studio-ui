import { Sheet, SheetContent, SheetHiddenTitle } from '@/components/ui/sheet'
import { AppSidebarDrawer, type AppSidebarNav } from '@/components/AppSidebar'

interface MobileNavDrawerProps extends AppSidebarNav {
  open: boolean
  onOpenChange: (open: boolean) => void
  onClose: () => void
  onNewPrompt: () => void
  onOpenSettings: () => void
}

export function MobileNavDrawer({ open, onOpenChange, ...sidebar }: MobileNavDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" hideClose className="hybrid-dark w-[min(86vw,300px)] overflow-hidden rounded-r-3xl bg-surface-dim text-on-surface">
        <SheetHiddenTitle>Navigation</SheetHiddenTitle>
        <AppSidebarDrawer {...sidebar} />
      </SheetContent>
    </Sheet>
  )
}
