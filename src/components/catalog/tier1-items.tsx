import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import type { CatalogCategory } from '@/data/navigation'
import type { ToastItem } from '@/components/ui/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/ui/field'
import { FormField } from '@/components/ui/form'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { DatePicker, DateRangePicker, type DateRange } from '@/components/ui/date-picker'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BarChart, ChartCard, DonutChart, KpiTile, LineChart } from '@/components/ui/charts'
import { ComposerCompositionDemo } from '@/components/catalog/composer-demo'
import { FileUploadCatalogDemo } from '@/components/catalog/file-upload-demo'

export interface CatalogItemContext {
  notify: (toast: Omit<ToastItem, 'id'>) => void
}

export interface CatalogItem {
  id: string
  title: string
  category: CatalogCategory
  keywords: string
  file: string
  description: string
  code: string
  wide?: boolean
  render: (ctx: CatalogItemContext) => React.ReactNode
}

/* -------------------------------------------------------------------------- */
/* Deterministic sample data                                                   */
/* -------------------------------------------------------------------------- */

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ITEMS = [
  ['FE', 'Ferrium Ore', 'Ore'],
  ['CU', 'Cuprium Ore', 'Ore'],
  ['AM', 'Amethyst Ore', 'Ore'],
  ['OR', 'Originium Ore', 'Ore'],
  ['BF', 'Buckflower', 'Plant'],
  ['JC', 'Jincao', 'Plant'],
  ['RR', 'Reed Rye', 'Plant'],
  ['CG', 'Coolant Gel', 'Component'],
  ['CD', 'Cast Die', 'Component'],
  ['HD', 'Heavy Cast Die', 'Component'],
  ['QF', 'Quadrant Fitting Fluid', 'Component'],
  ['TL', 'Tachyon Screening Lattice', 'Electronics'],
  ['CC', 'Cognitive Carrier', 'Electronics'],
  ['PT', 'Photoemission Tube', 'Electronics'],
] as const
const WAREHOUSES = ['Valley IV — North', 'Valley IV — South', 'Wuling Depot', 'Outpost 7']

type StockStatus = 'In stock' | 'Low' | 'Out'
export interface InventoryRow {
  id: string
  sku: string
  item: string
  category: string
  warehouse: string
  qty: number
  unitCost: number
  updated: Date
}

function makeInventory(n: number): InventoryRow[] {
  const r = rng(42)
  const now = Date.now()
  return Array.from({ length: n }, (_, i) => {
    const [code, item, category] = ITEMS[Math.floor(r() * ITEMS.length)]
    const qty = r() < 0.08 ? 0 : Math.floor(r() < 0.18 ? r() * 40 : 40 + r() * 2400)
    return {
      id: `row-${i}`,
      sku: `${code}-${String(1000 + i).padStart(4, '0')}`,
      item,
      category,
      warehouse: WAREHOUSES[Math.floor(r() * WAREHOUSES.length)],
      qty,
      unitCost: Math.round((4 + r() * 180) * 100) / 100,
      updated: new Date(now - Math.floor(r() * 45) * 86_400_000),
    }
  })
}

const statusOf = (qty: number): StockStatus => (qty === 0 ? 'Out' : qty < 40 ? 'Low' : 'In stock')
const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' })
const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

function StatusBadge({ qty }: { qty: number }) {
  const s = statusOf(qty)
  const map = {
    'In stock': ['success', 'check_circle'],
    Low: ['warning', 'error'],
    Out: ['danger', 'block'],
  } as const
  const [variant, icon] = map[s]
  return (
    <Badge variant={variant}>
      <Icon name={icon} size={13} />
      {s}
    </Badge>
  )
}

/* -------------------------------------------------------------------------- */
/* Demos                                                                       */
/* -------------------------------------------------------------------------- */

function FieldDemo() {
  const [email, setEmail] = React.useState('ops@valley-iv')
  const [notes, setNotes] = React.useState('')
  const emailError = email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Enter a full email address, like name@company.com.' : undefined
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Purchase order" description="Assigned automatically when saved." >
        <Input value="PO-2026-01482" readOnly />
      </Field>
      <Field label="Approver email" required error={emailError}>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Delivery notes" hint={`${notes.length}/240`} description="Visible to the receiving warehouse." className="sm:col-span-2">
        <Textarea value={notes} maxLength={240} onChange={(e) => setNotes(e.target.value)} placeholder="Dock 3, after 14:00…" className="min-h-[72px]" />
      </Field>
    </div>
  )
}

const WAREHOUSE_OPTIONS: ComboboxOption[] = [
  { value: 'v4n', label: 'Valley IV — North', description: '12,480 m² · 3 docks', icon: 'warehouse', group: 'Valley IV' },
  { value: 'v4s', label: 'Valley IV — South', description: '9,100 m² · 2 docks', icon: 'warehouse', group: 'Valley IV' },
  { value: 'wul', label: 'Wuling Depot', description: '15,020 m² · 4 docks', icon: 'warehouse', group: 'Wuling' },
  { value: 'o7', label: 'Outpost 7', description: 'Cold storage', icon: 'ac_unit', group: 'Outposts' },
  { value: 'o9', label: 'Outpost 9', description: 'Decommissioned', icon: 'block', group: 'Outposts', disabled: true },
]
const CATEGORY_OPTIONS: ComboboxOption[] = ['Ore', 'Plant', 'Component', 'Electronics', 'Consumable', 'Tool', 'Hazardous'].map((c) => ({
  value: c.toLowerCase(),
  label: c,
}))

const SUPPLIERS: ComboboxOption[] = [
  { value: 'gryph', label: 'Gryph Heavy Industries', description: 'Ore · 2-day lead', icon: 'factory' },
  { value: 'mtc', label: 'Mountain Contour Co.', description: 'Components · 5-day lead', icon: 'precision_manufacturing' },
  { value: 'wul', label: 'Wuling Agricultural', description: 'Plants · 3-day lead', icon: 'agriculture' },
]

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

// zod 4 schema: messages say what's wrong and how to fix it.
const poSchema = z.object({
  supplier: z
    .string()
    .nullable()
    .refine((v) => Boolean(v), 'Choose a supplier.'),
  approver: z.email('Enter a full email address, like name@company.com.'),
  quantity: z
    .number({ error: 'Enter a quantity.' })
    .int('Whole units only.')
    .min(1, 'Order at least 1 unit.')
    .max(10_000, 'Orders above 10,000 units need a supply contract.'),
  delivery: z.date({ error: 'Pick a delivery date.' }).refine((d) => d >= startOfToday(), 'Delivery can’t be in the past.'),
  notes: z.string().max(240, 'Keep notes under 240 characters.'),
})

function ValidatedFormDemo({ notify }: CatalogItemContext) {
  const form = useForm<z.input<typeof poSchema>, unknown, z.output<typeof poSchema>>({
    resolver: zodResolver(poSchema),
    mode: 'onTouched', // validate a field once it's been left, then live
    defaultValues: { supplier: null, approver: '', quantity: undefined, delivery: undefined, notes: '' },
  })
  const notes = form.watch('notes') ?? ''
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((po) => {
        notify({ title: `PO saved · ${po.quantity.toLocaleString()} units from ${SUPPLIERS.find((x) => x.value === po.supplier)?.label}`, variant: 'success' })
        form.reset()
      })}
      className="grid gap-4 sm:grid-cols-2"
    >
      <FormField
        control={form.control}
        name="supplier"
        label="Supplier"
        required
        render={(f) => <Combobox ref={f.ref} options={SUPPLIERS} value={f.value ?? null} onValueChange={(v) => { f.onChange(v); f.onBlur() }} placeholder="Choose a supplier" />}
      />
      <FormField control={form.control} name="approver" label="Approver email" required render={(f) => <Input type="email" autoComplete="email" {...f} />} />
      <FormField
        control={form.control}
        name="quantity"
        label="Quantity"
        required
        description="Units, 1–10,000."
        render={(f) => (
          <Input
            type="number"
            inputMode="numeric"
            name={f.name}
            ref={f.ref}
            onBlur={f.onBlur}
            value={f.value ?? ''}
            onChange={(e) => f.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
          />
        )}
      />
      <FormField
        control={form.control}
        name="delivery"
        label="Delivery date"
        required
        render={(f) => <DatePicker ref={f.ref} value={f.value} onValueChange={(d) => { f.onChange(d); f.onBlur() }} fromDate={new Date()} />}
      />
      <FormField
        control={form.control}
        name="notes"
        label="Notes for the warehouse"
        hint={`${notes.length}/240`}
        className="sm:col-span-2"
        render={(f) => <Textarea {...f} className="min-h-[72px]" placeholder="Dock 3, after 14:00…" />}
      />
      <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="neutral" onClick={() => form.reset()}>
          Reset
        </Button>
        <Button type="submit" variant="filled" disabled={form.formState.isSubmitting}>
          <Icon name="task_alt" size={17} />
          Save order
        </Button>
      </div>
    </form>
  )
}

function ComboboxDemo() {
  const [warehouse, setWarehouse] = React.useState<string | null>('v4n')
  const [cats, setCats] = React.useState<string[]>(['ore', 'component', 'electronics'])
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Destination warehouse" description="Searchable, grouped, with descriptions.">
        <Combobox options={WAREHOUSE_OPTIONS} value={warehouse} onValueChange={setWarehouse} placeholder="Choose a warehouse" searchPlaceholder="Search warehouses…" />
      </Field>
      <Field label="Item categories" description="Multi-select. Backspace removes the last chip.">
        <Combobox multiple options={CATEGORY_OPTIONS} value={cats} onValueChange={setCats} placeholder="Any category" searchPlaceholder="Search categories…" />
      </Field>
    </div>
  )
}

function DatePickerDemo() {
  const [date, setDate] = React.useState<Date | undefined>(new Date())
  const [range, setRange] = React.useState<DateRange | undefined>(() => {
    const to = new Date()
    to.setHours(0, 0, 0, 0)
    const from = new Date(to)
    from.setDate(from.getDate() - 6)
    return { from, to }
  })
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Delivery date" required>
        <DatePicker value={date} onValueChange={setDate} fromDate={new Date()} />
      </Field>
      <Field label="Reporting period" description="Presets cover what most reports need.">
        <DateRangePicker value={range} onValueChange={setRange} />
      </Field>
    </div>
  )
}

function ConfirmDemo({ notify }: CatalogItemContext) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ConfirmDialog
        trigger={<Button variant="filled"><Icon name="task_alt" size={17} />Approve order</Button>}
        title="Approve PO-2026-01482?"
        description="The supplier is notified and 1,204 units of Ferrium Ore are reserved at Valley IV — North."
        confirmLabel="Approve"
        onConfirm={() => new Promise<void>((r) => setTimeout(() => { notify({ title: 'Order approved', variant: 'success' }); r() }, 700))}
      />
      <ConfirmDialog
        tone="danger"
        trigger={<Button variant="danger"><Icon name="delete" size={16} />Delete 3 items</Button>}
        title="Delete 3 inventory items?"
        description="Stock history for these SKUs is removed. This can't be undone."
        confirmLabel="Delete items"
        onConfirm={() => notify({ title: '3 items deleted' })}
      />
    </div>
  )
}

function EmptyStateDemo() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl bg-surface-container-low">
        <EmptyState
          icon="inventory_2"
          title="No purchase orders yet"
          description="Orders you create or import show up here, grouped by supplier."
          action={
            <>
              <Button variant="filled" size="md"><Icon name="add" size={17} />New order</Button>
              <Button variant="surface" size="md">Import CSV</Button>
            </>
          }
        />
      </div>
      <div className="rounded-2xl bg-surface-container-low">
        <EmptyState size="sm" icon="search_off" title="No results for “tachyon”" description="Check the spelling or search by SKU." />
      </div>
    </div>
  )
}

function PaginationDemo() {
  const [page, setPage] = React.useState(5)
  const [size, setSize] = React.useState(25)
  const total = 1_482
  return (
    <Pagination
      pageIndex={page}
      pageCount={Math.ceil(total / size)}
      pageSize={size}
      totalRows={total}
      onPageChange={setPage}
      onPageSizeChange={(n) => {
        setSize(n)
        setPage(0)
      }}
    />
  )
}

function InventoryTableDemo({ notify }: CatalogItemContext) {
  const [data, setData] = React.useState(() => makeInventory(240))
  const columns = React.useMemo<DataTableColumn<InventoryRow>[]>(
    () => [
      { accessorKey: 'sku', header: 'SKU', size: 110, meta: { mono: true } },
      { accessorKey: 'item', header: 'Item', size: 210, meta: { editable: 'text' } },
      { accessorKey: 'category', header: 'Category', size: 120 },
      { accessorKey: 'warehouse', header: 'Warehouse', size: 170 },
      { accessorKey: 'qty', header: 'Qty', size: 96, meta: { align: 'right', editable: 'number' }, cell: (c) => c.getValue<number>().toLocaleString() },
      { accessorKey: 'unitCost', header: 'Unit cost', size: 112, meta: { align: 'right' }, cell: (c) => money.format(c.getValue<number>()) },
      {
        id: 'value',
        header: 'Value',
        size: 124,
        accessorFn: (r) => r.qty * r.unitCost,
        meta: { align: 'right' },
        cell: (c) => money.format(c.getValue<number>()),
      },
      { id: 'status', header: 'Status', size: 116, accessorFn: (r) => statusOf(r.qty), cell: (c) => <StatusBadge qty={c.row.original.qty} /> },
      { accessorKey: 'updated', header: 'Updated', size: 104, sortFn: 'datetime', cell: (c) => shortDate.format(c.getValue<Date>()) },
      {
        id: 'actions',
        size: 56,
        enableSorting: false,
        enableResizing: false,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: (c) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${c.row.original.sku}`}>
                <Icon name="more_vert" size={17} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => notify({ title: `Transfer started for ${c.row.original.sku}` })}>Transfer stock</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => notify({ title: `Reorder queued for ${c.row.original.sku}` })}>Reorder</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [notify]
  )

  return (
    <DataTable
      caption="Inventory"
      columns={columns}
      data={data}
      getRowId={(r) => r.id}
      selectable
      pinStart={['sku']}
      pinEnd={['actions']}
      initialSorting={[{ id: 'updated', desc: true }]}
      searchPlaceholder="Search SKU, item, warehouse…"
      maxHeight={440}
      onCellEdit={(row, columnId, value) => {
        setData((prev) => prev.map((r) => (r.id === row.id ? { ...r, [columnId]: value } : r)))
        notify({ title: `${row.sku} · ${columnId} updated`, variant: 'success' })
      }}
      toolbar={
        <Button variant="filled" size="md" onClick={() => notify({ title: 'Export started' })}>
          <Icon name="download" size={17} />
          Export
        </Button>
      }
      bulkActions={(rows, clear) => (
        <>
          <Button variant="filled" size="sm" onClick={() => { notify({ title: `Reorder queued for ${rows.length} items` }); clear() }}>
            Reorder
          </Button>
          <ConfirmDialog
            tone="danger"
            trigger={<Button variant="ghost" size="sm" className="text-on-primary-container hover:bg-on-primary-container/10 hover:text-on-primary-container">Delete</Button>}
            title={`Delete ${rows.length} items?`}
            description="Stock history for these SKUs is removed. This can't be undone."
            confirmLabel="Delete"
            onConfirm={() => {
              const ids = new Set(rows.map((r) => r.id))
              setData((prev) => prev.filter((r) => !ids.has(r.id)))
              clear()
              notify({ title: `${rows.length} items deleted` })
            }}
          />
        </>
      )}
    />
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function walk(seed: number, n: number, start: number, vol: number, drift = 0) {
  const r = rng(seed)
  let v = start
  return Array.from({ length: n }, () => {
    v = Math.max(0, v + (r() - 0.5) * vol + drift)
    return Math.round(v)
  })
}

function KpiDemo() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile label="Revenue" value="$2.48M" delta={0.124} trend={walk(1, 24, 80, 18, 2)} />
      <KpiTile label="Orders shipped" value="18,406" delta={0.031} trend={walk(2, 24, 600, 90, 6)} />
      <KpiTile label="Avg. fulfillment time" value="2.6 d" delta={-0.082} goodWhen="down" trend={walk(3, 24, 40, 6, -0.4)} />
      <KpiTile label="Return rate" value="3.9%" delta={0.006} goodWhen="down" trend={walk(4, 24, 30, 5, 0.2)} />
    </div>
  )
}

const REGIONS = [
  { name: 'Valley IV', data: walk(11, 12, 420, 70, 18) },
  { name: 'Wuling', data: walk(12, 12, 300, 60, 12) },
  { name: 'Outposts', data: walk(13, 12, 150, 40, 6) },
]

function LineDemo() {
  return (
    <ChartCard
      title="Revenue by region"
      description="Thousands of USD, monthly"
      table={{ columns: ['Month', ...REGIONS.map((s) => s.name)], rows: MONTHS.map((m, i) => [m, ...REGIONS.map((s) => s.data[i])]) }}
    >
      <LineChart categories={MONTHS} series={REGIONS} ariaLabel="Monthly revenue for Valley IV, Wuling and Outposts" />
    </ChartCard>
  )
}

const DAYS = Array.from({ length: 30 }, (_, i) => `${i + 1}`)
const THROUGHPUT = walk(21, 30, 5200, 900, 30)

function AreaDemo() {
  return (
    <ChartCard
      title="Daily throughput"
      description="Units processed · single series uses the control color"
      table={{ columns: ['Day', 'Units'], rows: DAYS.map((d, i) => [d, THROUGHPUT[i]]) }}
    >
      <LineChart area categories={DAYS} series={[{ name: 'Units', data: THROUGHPUT }]} ariaLabel="Daily units processed over 30 days" />
    </ChartCard>
  )
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4']
const CHANNELS = [
  { name: 'Direct', data: [420, 480, 510, 590] },
  { name: 'Distributors', data: [310, 290, 340, 360] },
  { name: 'Marketplace', data: [120, 180, 230, 260] },
  { name: 'Contracts', data: [90, 95, 110, 140] },
]

function StackedBarDemo() {
  return (
    <ChartCard
      title="Orders by channel"
      description="Stacked, quarterly"
      table={{ columns: ['Quarter', ...CHANNELS.map((c) => c.name)], rows: QUARTERS.map((q, i) => [q, ...CHANNELS.map((c) => c.data[i])]) }}
    >
      <BarChart stacked categories={QUARTERS} series={CHANNELS} ariaLabel="Quarterly orders stacked by channel" />
    </ChartCard>
  )
}

const VALUE_BY_CATEGORY = [
  { name: 'Ore', value: 1_240_000 },
  { name: 'Components', value: 860_000 },
  { name: 'Electronics', value: 540_000 },
  { name: 'Plants', value: 310_000 },
  { name: 'Consumables', value: 120_000 },
  { name: 'Tools', value: 64_000 },
  { name: 'Hazardous', value: 22_000 },
]

function DonutDemo() {
  return (
    <ChartCard
      title="Inventory value by category"
      description="Top 4 + Other"
      table={{ columns: ['Category', 'Value (USD)'], rows: VALUE_BY_CATEGORY.map((d) => [d.name, d.value]) }}
    >
      <DonutChart data={VALUE_BY_CATEGORY} centerLabel="Total value" ariaLabel="Inventory value split by category" />
    </ChartCard>
  )
}

function BigDataDemo() {
  const [n, setN] = React.useState(100_000)
  const [ms, setMs] = React.useState<number | null>(null)
  const { categories, series } = React.useMemo(() => {
    const t0 = performance.now()
    const r = rng(n)
    const a = new Array<number>(n)
    const b = new Array<number>(n)
    const cats = new Array<number>(n)
    let x = 500
    let y = 420
    for (let i = 0; i < n; i++) {
      x += (r() - 0.5) * 12 + Math.sin(i / 900) * 0.6
      y += (r() - 0.5) * 10 + Math.cos(i / 1300) * 0.5
      a[i] = Math.round(x * 10) / 10
      b[i] = Math.round(y * 10) / 10
      cats[i] = i
    }
    queueMicrotask(() => setMs(Math.round(performance.now() - t0)))
    return { categories: cats, series: [{ name: 'Sensor A', data: a }, { name: 'Sensor B', data: b }] }
  }, [n])
  return (
    <ChartCard
      title={`${n.toLocaleString()} points per series`}
      description="Canvas + LTTB downsampling + zoom (scroll or drag the slider)"
      actions={
        <div className="flex items-center gap-1">
          {[10_000, 100_000, 500_000].map((v) => (
            <Button key={v} variant={n === v ? 'tonal' : 'ghost'} size="sm" onClick={() => setN(v)}>
              {v >= 1000 ? `${v / 1000}k` : v}
            </Button>
          ))}
        </div>
      }
    >
      <LineChart categories={categories} series={series} height={300} ariaLabel={`Two sensor series with ${n} readings each`} valueFormatter={(v) => v.toFixed(0)} />
      {ms !== null && <span className="type-label text-on-surface-muted">Data generated in {ms} ms · rendered on canvas</span>}
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/* Catalog entries                                                             */
/* -------------------------------------------------------------------------- */

export const TIER1_ITEMS: CatalogItem[] = [
  {
    id: 'composer',
    title: 'Composable Input Bar (Teams / Slack)',
    category: 'Inputs & Forms',
    keywords: 'composer composition compound provider lifted state slack teams chat input dropzone thread edit forward',
    file: 'ui/composer.tsx',
    description:
      'Zero boolean mode props: build Channel, Thread, Edit, and Forward-modal composers from one compound primitive + decoupled { state, actions, meta } provider.',
    code: `// Lift Composer.Provider above unrelated siblings so external actions read context
<Composer.Provider state={state} actions={actions} meta={meta}>
  <Composer.Frame>
    <Composer.Input placeholder="Add an optional note…" />
    <Composer.Footer>
      <Composer.Actions>
        <Composer.FormatAction format="bold" />
        <Composer.FormatAction format="mention" />
      </Composer.Actions>
    </Composer.Footer>
  </Composer.Frame>
  <ForwardedMessagePreview />
  <ModalFooter>
    <Composer.CharCount />
    <Composer.Submit allowEmpty>Forward</Composer.Submit>
  </ModalFooter>
</Composer.Provider>`,
    wide: true,
    render: (ctx) => <ComposerCompositionDemo {...ctx} />,
  },
  {
    id: 'file-upload',
    title: 'File Upload (All Flavors)',
    category: 'Inputs & Forms',
    keywords: 'file upload dropzone drag drop attachment picker avatar progress chips validation',
    file: 'ui/file-upload.tsx',
    description:
      'Composable file upload primitives: dropzone + progress list, status-only indicator (1 / N files selected), inline form bar + filename chips, and avatar picker — with partial-batch validation, a11y announcements, and auto preview cleanup.',
    code: `// Dropzone + detailed list
<FileUpload.Root multiple accept=".pdf,image/*" maxSizeBytes={5_000_000}>
  <FileUpload.Dropzone />
  <FileUpload.Errors />
  <FileUpload.List />
</FileUpload.Root>

// Status-only button (no filenames)
<FileUpload.Root multiple>
  <FileUpload.Trigger>Upload files</FileUpload.Trigger>
  <FileUpload.StatusPill />
</FileUpload.Root>`,
    wide: true,
    render: (ctx) => <FileUploadCatalogDemo {...ctx} />,
  },
  {
    id: 'field',
    title: 'Form Field',
    category: 'Inputs & Forms',
    keywords: 'form field label description error validation required hint',
    file: 'ui/field.tsx',
    description: 'Label, helper text and errors wired to the control for screen readers. Errors carry an icon, never color alone.',
    code: `<Field label="Approver email" required error={error}>
  <Input type="email" value={email} onChange={…} />
</Field>`,
    render: () => <FieldDemo />,
  },
  {
    id: 'validated-form',
    title: 'Validated Form',
    category: 'Inputs & Forms',
    keywords: 'form validation zod react-hook-form schema submit errors required',
    file: 'ui/form.tsx · ui/field.tsx',
    description: 'react-hook-form + zod 4: FormField wires each control to its Field. Validates a field once you leave it, then live. Try Save with it empty.',
    code: `const form = useForm({ resolver: zodResolver(schema), mode: 'onTouched' })

<FormField control={form.control} name="approver" label="Approver email" required
  render={(field) => <Input type="email" {...field} />} />`,
    wide: true,
    render: (ctx) => <ValidatedFormDemo {...ctx} />,
  },
  {
    id: 'combobox',
    title: 'Combobox',
    category: 'Inputs & Forms',
    keywords: 'combobox autocomplete searchable select multi-select cmdk tags',
    file: 'ui/combobox.tsx',
    description: 'Searchable select on cmdk: groups, descriptions, disabled options, single or multi with chips.',
    code: `<Combobox options={warehouses} value={id} onValueChange={setId} />
<Combobox multiple options={categories} value={ids} onValueChange={setIds} />`,
    render: () => <ComboboxDemo />,
  },
  {
    id: 'date-picker',
    title: 'Date & Range Picker',
    category: 'Inputs & Forms',
    keywords: 'date picker calendar range presets daypicker period',
    file: 'ui/date-picker.tsx · ui/calendar.tsx',
    description: 'DayPicker v10 in Signal styling. Range picker leads with presets; selected days use the control pair.',
    code: `<DatePicker value={date} onValueChange={setDate} />
<DateRangePicker value={range} onValueChange={setRange} />`,
    render: () => <DatePickerDemo />,
  },
  {
    id: 'data-table',
    title: 'Data Table',
    category: 'Data & Layout',
    keywords: 'data table grid tanstack sort filter search selection bulk resize pin column visibility inline edit pagination density erp',
    file: 'ui/data-table.tsx',
    description:
      'TanStack Table v9: sort, search, select + bulk actions (Shift-click selects a range), resize (drag header edge), pinned SKU/actions, column visibility, inline edit (double-click Item or Qty). Try Density in the sidebar.',
    code: `<DataTable
  caption="Inventory"
  columns={columns}
  data={rows}
  selectable
  pinStart={['sku']}
  pinEnd={['actions']}
  onCellEdit={(row, col, value) => save(row.id, col, value)}
  bulkActions={(rows, clear) => <Button>Reorder</Button>}
/>`,
    wide: true,
    render: (ctx) => <InventoryTableDemo {...ctx} />,
  },
  {
    id: 'pagination',
    title: 'Pagination',
    category: 'Data & Layout',
    keywords: 'pagination pages paging rows per page',
    file: 'ui/pagination.tsx',
    description: 'Fixed-width page window, rows-per-page and a live range readout.',
    code: `<Pagination pageIndex={i} pageCount={n} pageSize={25} totalRows={1482}
  onPageChange={setI} onPageSizeChange={setSize} />`,
    render: () => <PaginationDemo />,
  },
  {
    id: 'confirm-dialog',
    title: 'Confirm Dialog',
    category: 'Overlays & Modals',
    keywords: 'confirm alert dialog destructive delete approve async',
    file: 'ui/confirm-dialog.tsx',
    description: 'Radix AlertDialog. Cancel gets initial focus; async confirms show a busy state; destructive tone for irreversible actions.',
    code: `<ConfirmDialog tone="danger" title="Delete 3 items?"
  trigger={<Button variant="danger">Delete</Button>}
  onConfirm={deleteItems} />`,
    render: (ctx) => <ConfirmDemo {...ctx} />,
  },
  {
    id: 'empty-state',
    title: 'Empty State',
    category: 'Feedback & Status',
    keywords: 'empty state zero no results nothing placeholder',
    file: 'ui/empty-state.tsx',
    description: 'What is missing, why, and the next step — inside the HUD bracket frame so every app’s empty screens match.',
    code: `<EmptyState icon="inventory_2" title="No purchase orders yet"
  description="…" action={<Button variant="filled">New order</Button>} />`,
    render: () => <EmptyStateDemo />,
  },
  {
    id: 'kpi-tiles',
    title: 'KPI Tiles',
    category: 'Charts',
    keywords: 'kpi stat tile metric number delta sparkline dashboard',
    file: 'ui/charts.tsx',
    description: 'Archivo display value, delta with icon + words (a rise can be bad: goodWhen="down"), sparkline trend.',
    code: `<KpiTile label="Revenue" value="$2.48M" delta={0.124} trend={series} />
<KpiTile label="Return rate" value="3.9%" delta={0.006} goodWhen="down" />`,
    wide: true,
    render: () => <KpiDemo />,
  },
  {
    id: 'line-chart',
    title: 'Line Chart',
    category: 'Charts',
    keywords: 'line chart time series multi series echarts legend tooltip',
    file: 'ui/charts.tsx',
    description: 'Endfield rarity order (gold › blue › green › purple › coral), crosshair tooltip, chart ⇄ table.',
    code: `<LineChart categories={months} series={[{ name: 'Valley IV', data }, …]} ariaLabel="…" />`,
    render: () => <LineDemo />,
  },
  {
    id: 'area-chart',
    title: 'Area Chart',
    category: 'Charts',
    keywords: 'area chart single series control color',
    file: 'ui/charts.tsx',
    description: 'One series uses the control color — yellow on dark, graphite on light — with a faint fill that never turns olive.',
    code: `<LineChart area categories={days} series={[{ name: 'Units', data }]} ariaLabel="…" />`,
    render: () => <AreaDemo />,
  },
  {
    id: 'bar-chart',
    title: 'Stacked Bar Chart',
    category: 'Charts',
    keywords: 'bar chart stacked grouped horizontal',
    file: 'ui/charts.tsx',
    description: 'Rounded data-end on the outer segment only, surface gaps between segments.',
    code: `<BarChart stacked categories={quarters} series={channels} ariaLabel="…" />`,
    render: () => <StackedBarDemo />,
  },
  {
    id: 'donut-chart',
    title: 'Donut Chart',
    category: 'Charts',
    keywords: 'donut pie part whole share',
    file: 'ui/charts.tsx',
    description: 'Parts of a whole, total in the middle; at most four slices, then a gray “Other” (the neutral rarity).',
    code: `<DonutChart data={valueByCategory} centerLabel="Total value" ariaLabel="…" />`,
    render: () => <DonutDemo />,
  },
  {
    id: 'big-data-chart',
    title: 'Large Datasets',
    category: 'Charts',
    keywords: 'big data 100k 500k points performance lttb sampling zoom canvas',
    file: 'ui/charts.tsx',
    description: 'Series past 5k points switch to LTTB sampling, progressive canvas rendering and zoom automatically.',
    code: `<LineChart categories={timestamps} series={[{ name: 'Sensor A', data: hundredK }]} ariaLabel="…" />`,
    wide: true,
    render: () => <BigDataDemo />,
  },
]
