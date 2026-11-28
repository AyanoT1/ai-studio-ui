import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/ui/field'
import { FormField } from '@/components/ui/form'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { DatePicker, DateRangePicker, type DateRange } from '@/components/ui/date-picker'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'

export function FieldDemo() {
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

export function ValidatedFormDemo({ notify }: CatalogItemContext) {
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

export function ComboboxDemo() {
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

export function DatePickerDemo() {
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

