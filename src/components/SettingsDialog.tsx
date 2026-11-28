import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { DensitySwitch, ProfileAvatar, ThemeSwitch } from '@/components/Sidebar'
import { PROFILE } from '@/data/profile'
import type { Density, ThemeAccent, ThemeMode } from '@/data/theme'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  theme: ThemeMode
  accent: ThemeAccent
  onSelectTheme: (mode: ThemeMode, accent: ThemeAccent) => void
  density: Density
  onDensityChange: (density: Density) => void
  onOpenApiKeys: () => void
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="type-label px-1 text-on-surface-muted">{label}</h3>
      <div className="flex flex-col gap-1 rounded-2xl bg-surface-container-high p-2">{children}</div>
    </section>
  )
}

/** The single home for appearance and account settings. */
export function SettingsDialog({
  open,
  onOpenChange,
  theme,
  accent,
  onSelectTheme,
  density,
  onDensityChange,
  onOpenApiKeys,
}: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(92vw,460px)] gap-5">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Appearance and account. Saved in this browser.</DialogDescription>
        </DialogHeader>

        <Section label="Account">
          <div className="flex items-center gap-3 px-1.5 py-1">
            <ProfileAvatar size={44} className="ring-surface-container-high" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[14px] font-semibold text-on-surface">{PROFILE.name}</span>
              <span className="truncate text-[12px] text-on-surface-muted">{PROFILE.role}</span>
            </span>
          </div>
        </Section>

        <Section label="Appearance">
          <ThemeSwitch mode={theme} accent={accent} onSelect={onSelectTheme} />
          <DensitySwitch density={density} onChange={onDensityChange} />
        </Section>

        <Section label="Developer">
          <div className="flex flex-wrap gap-2 p-1">
            <Button variant="surface" onClick={onOpenApiKeys}>
              <Icon name="key" size={16} />
              API key
            </Button>
            <Button variant="surface" asChild>
              <a href="https://github.com/AyanoT1/ai-studio-ui" target="_blank" rel="noreferrer">
                <Icon name="code" size={16} />
                GitHub repo
              </a>
            </Button>
          </div>
        </Section>
      </DialogContent>
    </Dialog>
  )
}
