import { useState } from 'react'
import { THEME_ICONS, THEME_LABELS, nextThemeMode } from '@/data/theme'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip } from '@/components/ui/tooltip'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Separator } from '@/components/ui/separator'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { ChipGroup, type ChipItem } from '@/components/ui/chip'
import type { CatalogItem } from '@/components/catalog/tier1-items'
import { useCatalogDemoActions, useCatalogDemoState } from '@/components/catalog/demo-context'

const INITIAL_GROUP_CHIPS: ChipItem[] = [
  { id: 'valley-iv', label: 'Valley IV', icon: 'location_on', variant: 'tonal' },
  { id: 'streaming', label: 'Streaming', icon: 'bolt' },
  { id: 'low-latency', label: 'Low latency', variant: 'success' },
  { id: 'json-schema', label: 'JSON Schema', icon: 'data_object' },
  { id: 'code-exec', label: 'Code Exec', icon: 'code' },
  { id: 'grounding', label: 'Grounding', icon: 'search' },
  { id: 'audit-log', label: 'Audit log', variant: 'outlined' },
]

const EXTRA_GROUP_CHIPS: ChipItem[] = [
  { id: 'wuling', label: 'Wuling Depot', icon: 'warehouse', variant: 'tonal' },
  { id: 'canary', label: 'Canary', variant: 'warning' },
  { id: 'rate-limit', label: 'Rate guard', variant: 'danger' },
  { id: 'cache', label: 'Prompt cache', icon: 'cached' },
]

const DASHBOARD_BADGES: ChipItem[] = [
  { id: 'live', label: 'Live · 118ms', icon: 'check_circle', variant: 'success' },
  { id: 'eu-west', label: 'EU-West', variant: 'surface' },
  { id: 'v2-5', label: 'v2.5', variant: 'outlined' },
  { id: 'soc2', label: 'SOC2', icon: 'verified_user', variant: 'tonal' },
  { id: 'gpu', label: 'H100 ×4', variant: 'surface' },
  { id: 'canary-b', label: 'Canary 10%', variant: 'warning' },
  { id: 'audit-b', label: 'Audited', variant: 'outlined' },
]

function ChipGroupDemo() {
  const [groupChips, setGroupChips] = useState<ChipItem[]>(INITIAL_GROUP_CHIPS)
  const [maxShown, setMaxShown] = useState<'2' | '3' | '4'>('3')

  const nextExtra = EXTRA_GROUP_CHIPS.find((c) => !groupChips.some((g) => g.id === c.id))
  const isModified =
    groupChips.length !== INITIAL_GROUP_CHIPS.length ||
    groupChips.some((c, i) => INITIAL_GROUP_CHIPS[i]?.id !== c.id)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="type-label text-on-surface-muted">Visible (N)</span>
          <SegmentedControl
            value={maxShown}
            onChange={setMaxShown}
            options={[
              { value: '2', label: '2' },
              { value: '3', label: '3' },
              { value: '4', label: '4' },
            ]}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="surface"
            size="sm"
            disabled={!nextExtra}
            onClick={() => nextExtra && setGroupChips((prev) => [...prev, nextExtra])}
          >
            <Icon name="add" size={15} />
            Add chip
          </Button>
          {isModified && (
            <Button variant="ghost" size="sm" onClick={() => setGroupChips(INITIAL_GROUP_CHIPS)}>
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="type-label text-on-surface-muted">Removable filter chips ({groupChips.length})</p>
        <div className="flex min-h-8 flex-wrap items-center rounded-xl bg-surface-container/60 px-3 py-2">
          <ChipGroup
            label="Active dashboard tags"
            max={Number(maxShown)}
            items={groupChips}
            onRemove={(id) => setGroupChips((prev) => prev.filter((c) => c.id !== id))}
          />
          {groupChips.length === 0 && (
            <span className="text-xs text-on-surface-muted">No active chips — click Reset or Add chip.</span>
          )}
        </div>
      </div>

      <Separator />

      <div className="space-y-1.5">
        <p className="type-label text-on-surface-muted">Read-only dashboard badges (N = {maxShown})</p>
        <ChipGroup label="Service status badges" max={Number(maxShown)} items={DASHBOARD_BADGES} />
      </div>
    </div>
  )
}

const TABLE_ROWS = [
  { id: '1', model: 'gemini-2.5-pro', context: '1,048,576', ttft: '240ms', status: 'Active' },
  { id: '2', model: 'gemini-2.5-flash', context: '1,048,576', ttft: '118ms', status: 'Active' },
  { id: '3', model: 'gemini-2.5-flash-lite', context: '1,048,576', ttft: '64ms', status: 'Preview' },
  { id: '4', model: 'imagen-3.0-generate', context: '—', ttft: '890ms', status: 'Beta' },
]

function ButtonsDemo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="filled">
          <Icon name="check" size={17} />
          Confirm
        </Button>
        <Button variant="neutral">Cancel</Button>
        <Button variant="tonal">
          <Icon name="code" size={16} />
          Tonal
        </Button>
        <Button variant="surface">Surface</Button>
        <Button variant="outlined">Outlined</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">
          <Icon name="delete" size={16} />
          Danger
        </Button>
      </div>
      <Separator />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="filled" size="sm">
          Small
        </Button>
        <Button variant="filled" size="md">
          Medium
        </Button>
        <Button variant="filled" size="lg">
          Large
        </Button>
        <Button variant="tonal" size="icon" aria-label="Sparkle">
          <Icon name="auto_awesome" size={18} />
        </Button>
        <Button variant="surface" size="icon" aria-label="Settings">
          <Icon name="tune" size={18} />
        </Button>
        <Button variant="filled" disabled>
          Disabled
        </Button>
      </div>
    </div>
  )
}

function SegmentedDemo() {
  const [segment, setSegment] = useState<'flash' | 'pro' | 'ultra'>('pro')
  const [chips, setChips] = useState(['Streaming', 'Grounding', 'JSON Schema', 'Code Exec'])
  return (
    <div className="space-y-4">
      <SegmentedControl
        value={segment}
        onChange={setSegment}
        options={[
          { value: 'flash', label: 'Flash', icon: 'bolt' },
          { value: 'pro', label: 'Pro', icon: 'auto_awesome' },
          { value: 'ultra', label: 'Ultra', icon: 'psychology' },
        ]}
      />
      <Separator />
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="tonal">Tonal</Badge>
        <Badge variant="surface">Surface</Badge>
        <Badge variant="success">Live · 118ms</Badge>
        <Badge variant="warning">Preview</Badge>
        <Badge variant="danger">Rate limit</Badge>
        <Badge variant="outlined">v2.5</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <ChipGroup
          label="Active filters"
          max={10}
          items={chips.map((c) => ({ id: c, label: c }))}
          onRemove={(id) => setChips((prev) => prev.filter((c) => c !== id))}
        />
        {chips.length < 4 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setChips(['Streaming', 'Grounding', 'JSON Schema', 'Code Exec'])}
          >
            Reset chips
          </Button>
        )}
      </div>
    </div>
  )
}

function InputsDemo() {
  return (
    <div className="space-y-3">
      <Input leadingIcon="search" pill placeholder="Search saved prompts or models..." />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Input leadingIcon="key" type="password" defaultValue="AIzaSyDemoKeyValue" />
        <Input error trailingIcon="error" defaultValue="Invalid schema syntax" />
      </div>
      <Textarea
        rows={2}
        placeholder="Write optional system instructions for the model..."
      />
    </div>
  )
}

function SwitchCheckboxRadioDemo() {
  const [switchA, setSwitchA] = useState(true)
  const [switchB, setSwitchB] = useState(false)
  const [checkA, setCheckA] = useState<boolean | 'indeterminate'>(true)
  const [checkB, setCheckB] = useState<boolean | 'indeterminate'>('indeterminate')
  const [radioVal, setRadioVal] = useState('balanced')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
          <Switch checked={switchA} onCheckedChange={setSwitchA} />
          <span>Thinking mode</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
          <Switch checked={switchB} onCheckedChange={setSwitchB} />
          <span>Code execution</span>
        </label>
        <label className="flex items-center gap-2.5 text-[13px] opacity-50">
          <Switch disabled checked />
          <span>Locked</span>
        </label>
      </div>
      <Separator />
      <div className="flex flex-wrap items-center gap-5">
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <Checkbox checked={checkA} onCheckedChange={setCheckA} />
          <span>Stream tokens</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <Checkbox checked={checkB} onCheckedChange={setCheckB} />
          <span>Indeterminate</span>
        </label>
      </div>
      <Separator />
      <RadioGroup
        value={radioVal}
        onValueChange={setRadioVal}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {[
          { id: 'fast', label: 'Fast', sub: 'Low latency' },
          { id: 'balanced', label: 'Balanced', sub: 'Default' },
          { id: 'deep', label: 'Deep', sub: 'Max budget' },
        ].map((opt) => (
          <label
            key={opt.id}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors duration-100',
              radioVal === opt.id
                ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
            )}
          >
            <RadioGroupItem value={opt.id} />
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium leading-tight">{opt.label}</div>
              <div className="text-[11px] opacity-75">{opt.sub}</div>
            </div>
          </label>
        ))}
      </RadioGroup>
    </div>
  )
}

function SliderSelectDemo() {
  const { tempVal, selectVal } = useCatalogDemoState()
  const { setTempVal, setSelectVal } = useCatalogDemoActions()
  const [rangeVal, setRangeVal] = useState([20, 75])
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-on-surface-variant">Temperature</span>
          <span className="font-mono tabular-nums text-on-surface">
            {tempVal[0].toFixed(2)}
          </span>
        </div>
        <Slider min={0} max={2} step={0.05} value={tempVal} onValueChange={setTempVal} />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-on-surface-variant">Context window slice (range)</span>
          <span className="font-mono tabular-nums text-on-surface">
            {rangeVal[0]}% – {rangeVal[1]}%
          </span>
        </div>
        <Slider min={0} max={100} step={1} value={rangeVal} onValueChange={setRangeVal} />
      </div>

      <Select value={selectVal} onValueChange={setSelectVal}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro · Flagship reasoning</SelectItem>
          <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash · Low latency</SelectItem>
          <SelectItem value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite · High throughput</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

function DialogSheetDemo() {
  const { theme, selectVal } = useCatalogDemoState()
  const { onNotify, onToggleTheme, setSelectVal } = useCatalogDemoActions()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<'general' | 'appearance' | 'models' | 'shortcuts'>(
    'general'
  )
  const [autoSave, setAutoSave] = useState(true)
  const [compactDensity, setCompactDensity] = useState(true)
  const [streamTokens, setStreamTokens] = useState(true)
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* Animated Settings Modal Trigger */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogTrigger asChild>
          <Button variant="filled">
            <Icon name="settings" size={17} />
            Open Settings Modal
          </Button>
        </DialogTrigger>
        <DialogContent className="w-[min(94vw,680px)] gap-0 overflow-hidden p-0">
          <div className="grid min-h-[380px] grid-cols-1 sm:grid-cols-[195px_1fr]">
            {/* Modal Left Nav */}
            <div className="flex flex-col gap-1 border-b border-outline-variant bg-surface-dim/60 p-3.5 sm:border-b-0 sm:border-r">
              <div className="mb-2 px-2.5 pt-1 text-[14px] font-medium text-on-surface">
                Settings
              </div>
              {(
                [
                  { id: 'general', label: 'General', icon: 'tune' },
                  { id: 'appearance', label: 'Appearance', icon: 'palette' },
                  { id: 'models', label: 'Model defaults', icon: 'auto_awesome' },
                  { id: 'shortcuts', label: 'Shortcuts', icon: 'keyboard' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSettingsTab(item.id)}
                  className={cn(
                    'flex h-9 cursor-pointer items-center gap-2.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-100',
                    settingsTab === item.id
                      ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                  )}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* Modal Right Pane */}
            <div className="flex flex-col p-6">
              <DialogHeader className="mb-4">
                <DialogTitle className="capitalize">{settingsTab}</DialogTitle>
                <DialogDescription>
                  Changes apply immediately with zero page reload.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 space-y-4">
                {settingsTab === 'general' && (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-container-high p-3.5">
                      <div>
                        <div className="text-[13.5px] font-medium">Auto-save prompts</div>
                        <div className="text-xs text-on-surface-variant">
                          Persist edits locally on every turn
                        </div>
                      </div>
                      <Switch checked={autoSave} onCheckedChange={setAutoSave} />
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-container-high p-3.5">
                      <div>
                        <div className="text-[13.5px] font-medium">Stream token output</div>
                        <div className="text-xs text-on-surface-variant">
                          Render chunks incrementally as they arrive
                        </div>
                      </div>
                      <Switch checked={streamTokens} onCheckedChange={setStreamTokens} />
                    </div>
                  </>
                )}

                {settingsTab === 'appearance' && (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-container-high p-3.5">
                      <div>
                        <div className="text-[13.5px] font-medium">Color theme</div>
                        <div className="text-xs text-on-surface-variant">
                          Active: Signal {THEME_LABELS[theme]}
                        </div>
                      </div>
                      <Button variant="tonal" size="sm" onClick={onToggleTheme}>
                        <Icon name={THEME_ICONS[nextThemeMode(theme)]} size={15} />
                        {THEME_LABELS[nextThemeMode(theme)]}
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-container-high p-3.5">
                      <div>
                        <div className="text-[13.5px] font-medium">Compact density</div>
                        <div className="text-xs text-on-surface-variant">
                          Tighter controls for desktop workbenches
                        </div>
                      </div>
                      <Switch checked={compactDensity} onCheckedChange={setCompactDensity} />
                    </div>
                  </>
                )}

                {settingsTab === 'models' && (
                  <div className="space-y-3 rounded-2xl bg-surface-container-high p-4">
                    <div className="text-xs font-medium text-on-surface-variant">
                      Default playground model
                    </div>
                    <Select value={selectVal} onValueChange={setSelectVal}>
                      <SelectTrigger className="bg-surface-container">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                        <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                        <SelectItem value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {settingsTab === 'shortcuts' && (
                  <div className="space-y-2 text-[13px]">
                    {[
                      ['Run prompt', 'Ctrl + Enter'],
                      ['Command palette', 'Ctrl + K'],
                      ['Toggle theme', 'Alt + T'],
                    ].map(([label, keys]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between rounded-xl bg-surface-container-high px-3.5 py-2.5"
                      >
                        <span>{label}</span>
                        <kbd className="rounded-md bg-surface-container px-2 py-0.5 font-mono text-[11px] text-on-surface-variant">
                          {keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setSettingsOpen(false)}>
                  Close
                </Button>
                <Button
                  variant="filled"
                  onClick={() => {
                    setSettingsOpen(false)
                    onNotify({
                      title: 'Settings saved',
                      description: 'Your workbench preferences were updated.',
                      variant: 'success',
                    })
                  }}
                >
                  Save changes
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Right Slide-Over Sheet */}
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="tonal">
            <Icon name="side_navigation" size={17} />
            Right Sheet
          </Button>
        </SheetTrigger>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Inspector Drawer</SheetTitle>
            <SheetDescription>
              Slides smoothly from the right edge with an M3 decelerate curve.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <Alert variant="info" title="Zero layout shift">
              Sheets render in a Radix Portal with focus trapping and Escape-key dismissal.
            </Alert>
            <div className="space-y-2">
              <label className="text-xs font-medium text-on-surface-variant">Endpoint alias</label>
              <Input defaultValue="prod-gemini-edge" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-on-surface-variant">Notes</label>
              <Textarea rows={3} placeholder="Add release notes..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-outline-variant p-4">
            <Button
              variant="filled"
              onClick={() =>
                onNotify({
                  title: 'Drawer action applied',
                  variant: 'success',
                })
              }
            >
              Apply
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Left Slide-Over Sheet */}
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="surface">
            <Icon name="menu_open" size={17} />
            Left Drawer
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Workspace Navigation</SheetTitle>
            <SheetDescription>Mobile-ready M3 navigation drawer.</SheetDescription>
          </SheetHeader>
          <div className="space-y-1 p-4">
            {['Prompts', 'Datasets', 'Evaluations', 'Fine-tuning', 'Quota'].map((name) => (
              <button
                key={name}
                type="button"
                className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-full px-4 text-[13.5px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              >
                <Icon name="folder_open" size={18} />
                <span>{name}</span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function PopoverDropdownCommandDemo() {
  const { tempVal } = useCatalogDemoState()
  const { onNotify, onOpenCommand, setTempVal } = useCatalogDemoActions()
  const [dropdownChecks, setDropdownChecks] = useState({ tokens: true, stream: true, wrap: false })
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="surface">
            <Icon name="tune" size={16} />
            Popover
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="space-y-3">
          <div>
            <div className="text-[13.5px] font-medium">Quick sampling</div>
            <div className="text-xs text-on-surface-variant">
              Adjust parameters without leaving the prompt.
            </div>
          </div>
          <Slider min={0} max={2} step={0.1} value={tempVal} onValueChange={setTempVal} />
          <div className="flex justify-between text-xs text-on-surface-variant">
            <span>Deterministic</span>
            <span className="font-mono text-on-surface">{tempVal[0].toFixed(1)}</span>
            <span>Creative</span>
          </div>
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="tonal">
            <span>Dropdown Menu</span>
            <Icon name="expand_more" size={16} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Prompt actions</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => onNotify({ title: 'Duplicated prompt', variant: 'success' })}
          >
            <Icon name="content_copy" size={16} />
            Duplicate
            <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => onNotify({ title: 'Exported JSON payload' })}
          >
            <Icon name="download" size={16} />
            Export JSON
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Display</DropdownMenuLabel>
          <DropdownMenuCheckboxItem
            checked={dropdownChecks.tokens}
            onCheckedChange={(v) => setDropdownChecks((s) => ({ ...s, tokens: Boolean(v) }))}
          >
            Show token counts
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={dropdownChecks.wrap}
            onCheckedChange={(v) => setDropdownChecks((s) => ({ ...s, wrap: Boolean(v) }))}
          >
            Word wrap code
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            destructive
            onSelect={() =>
              onNotify({
                title: 'Prompt moved to trash',
                variant: 'danger',
                actionLabel: 'Undo',
                onAction: () => onNotify({ title: 'Restored prompt', variant: 'success' }),
              })
            }
          >
            <Icon name="delete" size={16} />
            Delete prompt
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="outlined" onClick={onOpenCommand}>
        <Icon name="search" size={16} />
        Command Palette
        <kbd className="ml-1 rounded-md bg-surface-container-high px-1.5 py-0.5 font-mono text-[10.5px] text-on-surface-muted">
          Ctrl+K
        </kbd>
      </Button>

      <Tooltip content="Material 3 plain tooltip (150ms pop)" side="top">
        <Button variant="ghost" size="icon" aria-label="Tooltip demo">
          <Icon name="help_outline" size={18} />
        </Button>
      </Tooltip>
    </div>
  )
}

function AlertsToastsDemo() {
  const { onNotify } = useCatalogDemoActions()
  return (
    <div className="space-y-3">
      <Alert variant="info" title="Grounding with Google Search">
        Responses include live web citations automatically.
      </Alert>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Alert variant="success">Deployment verified · HTTP 200</Alert>
        <Alert variant="warning">Approaching 80% token budget</Alert>
      </div>
      <Alert variant="danger" title="Rate limit exceeded">
        Switch to Gemini 2.5 Flash-Lite or retry in 10 seconds.
      </Alert>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          variant="tonal"
          size="sm"
          onClick={() =>
            onNotify({
              title: 'Saved to library',
              description: 'Prompt snapshot synced locally.',
              variant: 'success',
              actionLabel: 'Undo',
              onAction: () => onNotify({ title: 'Snapshot reverted' }),
            })
          }
        >
          <Icon name="notifications" size={15} />
          Trigger Success Toast
        </Button>
        <Button
          variant="surface"
          size="sm"
          onClick={() =>
            onNotify({
              title: 'Copied cURL snippet',
              description: 'Ready to paste into your terminal.',
            })
          }
        >
          Trigger Info Toast
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() =>
            onNotify({
              title: 'Stream interrupted',
              description: 'Connection dropped before completion.',
              variant: 'danger',
            })
          }
        >
          Trigger Error Toast
        </Button>
      </div>
    </div>
  )
}

function ProgressSkeletonDemo() {
  const [progressVal, setProgressVal] = useState(64)
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-on-surface-variant">Determinate progress</span>
          <span className="font-mono tabular-nums text-on-surface">{progressVal}%</span>
        </div>
        <Progress value={progressVal} />
        <div className="flex gap-1.5 pt-1">
          <Button
            variant="surface"
            size="sm"
            onClick={() => setProgressVal((v) => Math.min(100, v + 15))}
          >
            +15%
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setProgressVal(20)}>
            Reset
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs text-on-surface-variant">Indeterminate streaming bar</span>
        <Progress indeterminate />
      </div>

      <Separator />

      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    </div>
  )
}

function TabsAccordionDemo() {
  return (
    <div className="space-y-4">
      <Tabs defaultValue="ts" className="space-y-2.5">
        <TabsList>
          <TabsTrigger value="ts">TypeScript</TabsTrigger>
          <TabsTrigger value="py">Python</TabsTrigger>
          <TabsTrigger value="rest">REST</TabsTrigger>
        </TabsList>
        <TabsContent
          value="ts"
          className="rounded-xl bg-surface-container p-3 font-mono text-xs text-on-surface-variant"
        >
          npm install @google/genai
        </TabsContent>
        <TabsContent
          value="py"
          className="rounded-xl bg-surface-container p-3 font-mono text-xs text-on-surface-variant"
        >
          pip install google-genai
        </TabsContent>
        <TabsContent
          value="rest"
          className="rounded-xl bg-surface-container p-3 font-mono text-xs text-on-surface-variant"
        >
          POST /v1beta/models/gemini-2.5-pro:streamGenerateContent
        </TabsContent>
      </Tabs>

      <Accordion type="single" collapsible defaultValue="a1" className="space-y-2">
        <AccordionItem value="a1">
          <AccordionTrigger>Why tonal surfaces over borders?</AccordionTrigger>
          <AccordionContent>
            Stepped background tones create clear spatial hierarchy with far less visual noise
            than drawing 1px outlines around every control.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="a2">
          <AccordionTrigger>How fast are the enter/exit curves?</AccordionTrigger>
          <AccordionContent>
            Every overlay uses Material 3 emphasized-decelerate curves between 150ms and 240ms
            so interactions feel fluid without ever delaying clicks.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

function AvatarBreadcrumbCardDemo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink>Workspace</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink>Prompts</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>M3 Catalog</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex items-center -space-x-2">
          {['SR', 'AI', 'M3'].map((initials, idx) => (
            <Avatar key={initials} className="ring-2 ring-surface">
              <AvatarFallback
                className={cn(
                  idx === 1 && 'bg-tertiary-container text-on-tertiary-container',
                  idx === 2 && 'bg-surface-container-highest text-on-surface'
                )}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Card variant="tonal">
          <CardHeader className="p-3.5 pb-1.5">
            <CardTitle className="text-[13.5px]">Tonal</CardTitle>
            <CardDescription className="text-xs">Default M3 surface</CardDescription>
          </CardHeader>
          <CardContent className="px-3.5 pb-3.5 text-xs text-on-surface-variant">
            Zero border, calm contrast.
          </CardContent>
        </Card>
        <Card variant="elevated">
          <CardHeader className="p-3.5 pb-1.5">
            <CardTitle className="text-[13.5px]">Elevated</CardTitle>
            <CardDescription className="text-xs">Stepped + subtle shadow</CardDescription>
          </CardHeader>
          <CardContent className="px-3.5 pb-3.5 text-xs text-on-surface-variant">
            Ideal for floating summaries.
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardHeader className="p-3.5 pb-1.5">
            <CardTitle className="text-[13.5px]">Outlined</CardTitle>
            <CardDescription className="text-xs">1px hairline ring</CardDescription>
          </CardHeader>
          <CardFooter className="px-3.5 pb-3.5 pt-0">
            <Badge variant="tonal">Clean</Badge>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

function TableDemo() {
  const [selectedRows, setSelectedRows] = useState<string[]>(['1', '2'])
    const allSelected = selectedRows.length === TABLE_ROWS.length
    const toggleAll = () =>
      setSelectedRows(allSelected ? [] : TABLE_ROWS.map((r) => r.id))
    const toggleOne = (id: string) =>
      setSelectedRows((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      )

    return (
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10">
              <Checkbox
                checked={
                  allSelected
                    ? true
                    : selectedRows.length > 0
                      ? 'indeterminate'
                      : false
                }
                onCheckedChange={toggleAll}
              />
            </TableHead>
            <TableHead>Model ID</TableHead>
            <TableHead>Context Window</TableHead>
            <TableHead>Median TTFT</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {TABLE_ROWS.map((row) => {
            const isSelected = selectedRows.includes(row.id)
            return (
              <TableRow key={row.id} data-selected={isSelected}>
                <TableCell>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleOne(row.id)}
                  />
                </TableCell>
                <TableCell className="font-mono text-[12.5px] font-medium">
                  {row.model}
                </TableCell>
                <TableCell className="font-mono text-[12.5px] tabular-nums text-on-surface-variant">
                  {row.context}
                </TableCell>
                <TableCell className="font-mono text-[12.5px] tabular-nums">
                  {row.ttft}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      row.status === 'Active'
                        ? 'success'
                        : row.status === 'Preview'
                          ? 'tonal'
                          : 'warning'
                    }
                  >
                    {row.status}
                  </Badge>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    )
}

export const BUILTIN_ITEMS: CatalogItem[] = [
  {
    id: 'buttons',
    title: 'Button',
    category: 'Buttons & Actions',
    keywords: 'button pill filled tonal ghost danger icon cta',
    file: 'ui/button.tsx',
    description: 'Confirm is signal yellow, cancel is a neutral white plate; tonal fills for everything else.',
    code: `<Button variant="filled">Confirm</Button>
<Button variant="neutral">Cancel</Button>
<Button variant="tonal">Get code</Button>
<Button variant="surface">Compare</Button>
<Button variant="outlined">Export</Button>
<Button variant="ghost" size="icon"><Icon name="tune" /></Button>`,
    render: () => <ButtonsDemo />,
  },
  {
    id: 'segmented',
    title: 'Segmented Control & Badges',
    category: 'Buttons & Actions',
    keywords: 'segmented toggle group badge chip pill tag',
    file: 'ui/segmented-control.tsx · ui/badge.tsx',
    description: 'Material 3 pill segmented selector and removable tonal filter chips.',
    code: `<SegmentedControl
  value={tier}
  onChange={setTier}
  options={[
    { value: 'flash', label: 'Flash', icon: 'bolt' },
    { value: 'pro', label: 'Pro', icon: 'auto_awesome' },
    { value: 'ultra', label: 'Ultra', icon: 'psychology' },
  ]}
/>`,
    render: () => <SegmentedDemo />,
  },
  {
    id: 'chip-group',
    title: 'Chip Group',
    category: 'Buttons & Actions',
    keywords: 'chip group badge overflow collapse expand animated pill tag dashboard +n',
    file: 'ui/chip.tsx',
    description:
      'Animated chip & badge rows: shows the first N, collapses overflow into +M, cascades open on click, and offers ‹ to collapse again.',
    code: `<ChipGroup
  label="Service tags"
  max={3}
  items={tags}
  onRemove={(id) => setTags((t) => t.filter((x) => x.id !== id))}
/>`,
    render: () => <ChipGroupDemo />,
  },
  {
    id: 'inputs',
    title: 'Input & Textarea',
    category: 'Inputs & Forms',
    keywords: 'input field search textarea form error',
    file: 'ui/input.tsx · ui/textarea.tsx',
    description: 'Filled tonal fields with quiet focus rings instead of hard outer borders.',
    code: `<Input leadingIcon="search" pill placeholder="Search prompts..." />
<Input error defaultValue="Invalid API key" />
<Textarea placeholder="System instructions..." />`,
    render: () => <InputsDemo />,
  },
  {
    id: 'switch-checkbox-radio',
    title: 'Switch, Checkbox & Radio Group',
    category: 'Inputs & Forms',
    keywords: 'switch toggle checkbox radio form radix',
    file: 'ui/switch.tsx · ui/checkbox.tsx · ui/radio-group.tsx',
    description: 'Authentic M3 checkmark pill switches, 18px checkboxes, and tonal radio options.',
    code: `<Switch checked={enabled} onCheckedChange={setEnabled} />
<Checkbox checked={checked} onCheckedChange={setChecked} />
<RadioGroup value={mode} onValueChange={setMode}>...</RadioGroup>`,
    render: () => <SwitchCheckboxRadioDemo />,
  },
  {
    id: 'slider-select',
    title: 'Slider & Select',
    category: 'Inputs & Forms',
    keywords: 'slider range select dropdown combobox temperature',
    file: 'ui/slider.tsx · ui/select.tsx',
    description: '4px active-track M3 slider with focus halo and animated tonal dropdown select.',
    code: `<Slider min={0} max={2} step={0.05} value={temp} onValueChange={setTemp} />
<Select value={model} onValueChange={setModel}>
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>...</SelectContent>
</Select>`,
    render: () => <SliderSelectDemo />,
  },
  {
    id: 'dialog-sheet',
    title: 'Animated Settings Modal & Side Sheets',
    category: 'Overlays & Modals',
    keywords: 'dialog modal settings animation sheet drawer overlay',
    file: 'ui/dialog.tsx · ui/sheet.tsx',
    description: 'Emphasized-decelerate Material 3 enter/exit animations on modals and drawers.',
    code: `<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent className="rounded-3xl">...</DialogContent>
</Dialog>

<Sheet>
  <SheetTrigger asChild><Button>Open Sheet</Button></SheetTrigger>
  <SheetContent side="right">...</SheetContent>
</Sheet>`,
    render: () => <DialogSheetDemo />,
  },
  {
    id: 'popover-dropdown-command',
    title: 'Popover, Dropdown Menu, Command & Tooltip',
    category: 'Overlays & Modals',
    keywords: 'popover dropdown menu command palette tooltip shortcut',
    file: 'ui/popover.tsx · ui/dropdown-menu.tsx · ui/command.tsx · ui/tooltip.tsx',
    description: 'Fast animated floating surfaces built on Radix portals.',
    code: `<Popover>
  <PopoverTrigger asChild><Button variant="surface">Quick config</Button></PopoverTrigger>
  <PopoverContent>...</PopoverContent>
</Popover>`,
    render: () => <PopoverDropdownCommandDemo />,
  },
  {
    id: 'alerts-toasts',
    title: 'Alert Banners & Toast Snackbars',
    category: 'Feedback & Status',
    keywords: 'alert banner callout toast snackbar notification',
    file: 'ui/alert.tsx · ui/toast.tsx',
    description: 'Tonal semantic callouts and animated bottom-right snackbars with undo actions.',
    code: `<Alert variant="info" title="Grounding enabled">
  Responses include real-time Search citations.
</Alert>`,
    render: () => <AlertsToastsDemo />,
  },
  {
    id: 'progress-skeleton',
    title: 'Progress & Skeleton',
    category: 'Feedback & Status',
    keywords: 'progress bar loader indeterminate skeleton shimmer',
    file: 'ui/progress.tsx · ui/skeleton.tsx',
    description: 'Slim M3 linear progress indicators and quiet tonal skeleton placeholders.',
    code: `<Progress value={64} />
<Progress indeterminate />
<Skeleton className="h-4 w-3/4" />`,
    render: () => <ProgressSkeletonDemo />,
  },
  {
    id: 'tabs-accordion',
    title: 'Tabs & Accordion',
    category: 'Data & Layout',
    keywords: 'tabs pill accordion collapsible expand',
    file: 'ui/tabs.tsx · ui/accordion.tsx',
    description: 'Tonal pill tabs and smooth height-animated Radix accordions.',
    code: `<Tabs defaultValue="ts">
  <TabsList>
    <TabsTrigger value="ts">TypeScript</TabsTrigger>
    <TabsTrigger value="py">Python</TabsTrigger>
  </TabsList>
</Tabs>`,
    render: () => <TabsAccordionDemo />,
  },
  {
    id: 'avatar-breadcrumb-card',
    title: 'Avatar, Breadcrumb & Cards',
    category: 'Data & Layout',
    keywords: 'avatar breadcrumb card tonal elevated outlined',
    file: 'ui/avatar.tsx · ui/breadcrumb.tsx · ui/card.tsx',
    description: 'Tonal initial avatars, crisp navigation breadcrumbs, and M3 card surfaces.',
    code: `<Card variant="tonal">
  <CardHeader><CardTitle>Tonal Card</CardTitle></CardHeader>
  <CardContent>Soft surface elevation.</CardContent>
</Card>`,
    render: () => <AvatarBreadcrumbCardDemo />,
  },
  {
    id: 'table',
    title: 'Table',
    category: 'Data & Layout',
    keywords: 'table grid data rows selection tabular',
    file: 'ui/table.tsx',
    description: 'Quiet horizontal dividers, tabular numerals, and row selection without spreadsheet clutter.',
    wide: true,
    code: `<Table>
  <TableHeader>
    <TableRow><TableHead>Model</TableHead><TableHead>TTFT</TableHead></TableRow>
  </TableHeader>
  <TableBody>...</TableBody>
</Table>`,
    render: () => <TableDemo />,
  },
]
