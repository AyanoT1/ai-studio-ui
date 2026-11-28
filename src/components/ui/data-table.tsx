import * as React from 'react'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type ColumnPinningState,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Checkbox } from './checkbox'
import { EmptyState } from './empty-state'
import { Icon } from './icon'
import { Input } from './input'
import { Pagination } from './pagination'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from './dropdown-menu'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Numbers right-align with tabular figures. */
    align?: 'left' | 'right' | 'center'
    /** Enables inline editing for the cell (double-click or Enter). */
    editable?: 'text' | 'number'
    /** Name in the column-visibility menu when the header isn't a string. */
    label?: string
    /** IDs, SKUs, codes. */
    mono?: boolean
  }
}

export interface DataTableProps<T> {
  /** Accessible name for the table. */
  caption: string
  columns: ColumnDef<T, any>[] // eslint-disable-line @typescript-eslint/no-explicit-any
  data: T[]
  getRowId?: (row: T, index: number) => string
  /** Adds a checkbox column and the selection bar. */
  selectable?: boolean
  /** Actions shown in the selection bar while rows are selected. */
  bulkActions?: (rows: T[], clearSelection: () => void) => React.ReactNode
  /** Extra controls on the right of the toolbar (filters, export, create). */
  toolbar?: React.ReactNode
  searchPlaceholder?: string
  initialPageSize?: number
  initialSorting?: SortingState
  /** Column ids pinned to the left / right edge. */
  pinLeft?: string[]
  pinRight?: string[]
  /** Called when an editable cell commits a new value. */
  onCellEdit?: (row: T, columnId: string, value: string | number) => void
  emptyState?: React.ReactNode
  /** Scroll height for the body; the header stays sticky. */
  maxHeight?: number | string
  className?: string
}

const SELECT_ID = '__select'

function pinStyle<T>(column: Column<T>, isHeader: boolean): React.CSSProperties {
  const pinned = column.getIsPinned()
  return {
    width: column.getSize(),
    ...(pinned && {
      position: 'sticky',
      left: pinned === 'left' ? column.getStart('left') : undefined,
      right: pinned === 'right' ? column.getAfter('right') : undefined,
      zIndex: isHeader ? 3 : 1,
    }),
  }
}

function pinEdge<T>(column: Column<T>) {
  const pinned = column.getIsPinned()
  if (pinned === 'left' && column.getIsLastColumn('left')) return 'shadow-[inset_-1px_0_0_var(--outline-variant)]'
  if (pinned === 'right' && column.getIsFirstColumn('right')) return 'shadow-[inset_1px_0_0_var(--outline-variant)]'
  return ''
}

function EditableCell({
  value,
  type,
  align,
  onCommit,
  children,
}: {
  value: unknown
  type: 'text' | 'number'
  align?: 'left' | 'right' | 'center'
  onCommit: (value: string | number) => void
  children: React.ReactNode
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState('')
  const cellRef = React.useRef<HTMLDivElement>(null)

  const start = () => {
    setDraft(value == null ? '' : String(value))
    setEditing(true)
  }
  const finish = (commit: boolean) => {
    setEditing(false)
    if (commit) {
      const next = type === 'number' ? Number(draft) : draft
      if (type === 'number' && Number.isNaN(next)) return
      if (next !== value) onCommit(next)
    }
    requestAnimationFrame(() => cellRef.current?.focus())
  }

  if (editing) {
    return (
      <input
        autoFocus
        type={type === 'number' ? 'number' : 'text'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') finish(true)
          if (e.key === 'Escape') finish(false)
        }}
        className={cn(
          '-mx-1.5 h-[calc(var(--row-h)-10px)] w-[calc(100%+0.75rem)] rounded-lg bg-surface px-1.5 text-(length:--cell-text) text-on-surface ring-2 ring-primary-ink outline-none tabular-nums',
          align === 'right' && 'text-right'
        )}
      />
    )
  }
  return (
    <div
      ref={cellRef}
      tabIndex={0}
      role="button"
      aria-label="Edit cell"
      onDoubleClick={start}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'F2') {
          e.preventDefault()
          start()
        }
      }}
      className={cn(
        'group/edit -mx-1.5 flex min-h-6 cursor-text items-center gap-1 rounded-md px-1.5 outline-none hover:bg-on-surface/5 focus-visible:ring-2 focus-visible:ring-primary-ink',
        align === 'right' && 'justify-end'
      )}
    >
      <span className="truncate">{children}</span>
      <Icon name="edit" size={13} className="shrink-0 text-on-surface-muted opacity-0 group-hover/edit:opacity-100" />
    </div>
  )
}

/**
 * Data table (TanStack Table v8): sorting, global search, selection with
 * bulk actions, column resize, left/right pinning, column visibility,
 * inline editing, density-aware rows, pagination and an empty state.
 */
export function DataTable<T>({
  caption,
  columns,
  data,
  getRowId,
  selectable = false,
  bulkActions,
  toolbar,
  searchPlaceholder = 'Search…',
  initialPageSize = 10,
  initialSorting = [],
  pinLeft = [],
  pinRight = [],
  onCellEdit,
  emptyState,
  maxHeight = 520,
  className,
}: DataTableProps<T>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting)
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [globalFilter, setGlobalFilter] = React.useState('')
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [columnPinning, setColumnPinning] = React.useState<ColumnPinningState>({
    left: [...(selectable ? [SELECT_ID] : []), ...pinLeft],
    right: pinRight,
  })
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: initialPageSize })

  const allColumns = React.useMemo<ColumnDef<T, any>[]>(() => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!selectable) return columns
    const select: ColumnDef<T> = {
      id: SELECT_ID,
      size: 44,
      enableResizing: false,
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          aria-label="Select all rows on this page"
          checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(v === true)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox aria-label="Select row" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(v === true)} />
      ),
    }
    return [select, ...columns]
  }, [columns, selectable])

  const table = useReactTable({
    data,
    columns: allColumns,
    getRowId,
    state: { sorting, rowSelection, globalFilter, columnVisibility, columnPinning, pagination },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: (v: string) => {
      setGlobalFilter(v)
      setPagination((p) => ({ ...p, pageIndex: 0 }))
    },
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    enableRowSelection: selectable,
    columnResizeMode: 'onChange',
    defaultColumn: { size: 150, minSize: 64, maxSize: 640 },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original)
  const clearSelection = () => setRowSelection({})
  const rows = table.getRowModel().rows
  const filteredCount = table.getFilteredRowModel().rows.length
  const hideable = table.getAllLeafColumns().filter((c) => c.getCanHide())

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {/* Toolbar ⇄ selection bar */}
      {selectable && selectedRows.length > 0 ? (
        <div className="flex h-(--control-h) items-center justify-between gap-3 rounded-xl bg-inverse-surface px-3 text-on-inverse-surface">
          <span className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] tabular-nums text-on-primary">
              {selectedRows.length}
            </span>
            selected
          </span>
          <div className="flex items-center gap-1.5">
            {bulkActions?.(selectedRows, clearSelection)}
            <Button variant="ghost" size="sm" onClick={clearSelection} className="text-on-inverse-surface hover:bg-on-inverse-surface/10 hover:text-on-inverse-surface">
              Clear
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full max-w-xs">
            <Input
              leadingIcon="search"
              value={globalFilter}
              onChange={(e) => table.setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={`Search ${caption}`}
            />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {toolbar}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="surface" size="md">
                  <Icon name="view_column" size={17} />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[12rem]">
                <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
                {hideable.map((c) => (
                  <DropdownMenuCheckboxItem
                    key={c.id}
                    checked={c.getIsVisible()}
                    onCheckedChange={(v) => c.toggleVisibility(v === true)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {c.columnDef.meta?.label ?? (typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="overflow-auto rounded-2xl bg-surface-container ring-1 ring-outline-variant" style={{ maxHeight }}>
        <table
          aria-label={caption}
          aria-rowcount={filteredCount}
          className="border-separate border-spacing-0 text-(length:--cell-text)"
          style={{ width: table.getTotalSize(), minWidth: '100%', tableLayout: 'fixed' }}
        >
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const col = header.column
                  const sorted = col.getIsSorted()
                  const align = col.columnDef.meta?.align
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                      style={pinStyle(col, true)}
                      className={cn(
                        'group/th sticky top-0 z-[2] h-(--row-h) border-b border-outline-variant bg-surface-container px-(--cell-px) text-left text-[11.5px] font-semibold whitespace-nowrap text-on-surface-variant',
                        col.getIsPinned() && 'z-[4]',
                        pinEdge(col),
                        align === 'right' && 'text-right',
                        align === 'center' && 'text-center'
                      )}
                    >
                      {header.isPlaceholder ? null : col.getCanSort() ? (
                        <button
                          type="button"
                          onClick={col.getToggleSortingHandler()}
                          className={cn(
                            'inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md outline-none hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary-ink',
                            align === 'right' && 'flex-row-reverse',
                            sorted && 'text-on-surface'
                          )}
                        >
                          <span className="truncate">{flexRender(col.columnDef.header, header.getContext())}</span>
                          <Icon
                            name={sorted === 'asc' ? 'arrow_upward' : sorted === 'desc' ? 'arrow_downward' : 'swap_vert'}
                            size={14}
                            className={cn(!sorted && 'opacity-0 group-hover/th:opacity-60')}
                          />
                        </button>
                      ) : (
                        <span className={cn('inline-flex', col.id === SELECT_ID && 'translate-y-[3px]')}>
                          {flexRender(col.columnDef.header, header.getContext())}
                        </span>
                      )}
                      {col.getCanResize() && (
                        <div
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Resize ${col.columnDef.meta?.label ?? col.id}`}
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => col.resetSize()}
                          className={cn(
                            'absolute top-2 right-0 bottom-2 w-1 cursor-col-resize touch-none rounded-full transition-colors select-none',
                            col.getIsResizing() ? 'bg-control' : 'bg-transparent group-hover/th:bg-outline'
                          )}
                        />
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className="p-0">
                  <div className="sticky left-0">
                    {emptyState ?? (
                      <EmptyState
                        size="sm"
                        icon={globalFilter ? 'search_off' : 'inbox'}
                        title={globalFilter ? `No results for “${globalFilter}”` : 'Nothing here yet'}
                        description={globalFilter ? 'Try a different search, or clear it to see every row.' : undefined}
                        action={
                          globalFilter && (
                            <Button variant="surface" size="sm" onClick={() => table.setGlobalFilter('')}>
                              Clear search
                            </Button>
                          )
                        }
                      />
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} data-selected={row.getIsSelected() || undefined} className="group/tr">
                  {row.getVisibleCells().map((cell) => {
                    const col = cell.column
                    const meta = col.columnDef.meta
                    const content = flexRender(col.columnDef.cell, cell.getContext())
                    return (
                      <td
                        key={cell.id}
                        style={pinStyle(col, false)}
                        className={cn(
                          'h-(--row-h) truncate border-b border-outline-variant/70 px-(--cell-px) align-middle text-on-surface transition-colors duration-75',
                          'bg-surface-container group-hover/tr:bg-surface-container-high group-data-[selected]/tr:bg-surface-container-highest',
                          pinEdge(col),
                          meta?.align === 'right' && 'text-right tabular-nums',
                          meta?.align === 'center' && 'text-center',
                          meta?.mono && 'font-mono text-[0.95em]'
                        )}
                      >
                        {meta?.editable && onCellEdit ? (
                          <EditableCell
                            value={cell.getValue()}
                            type={meta.editable}
                            align={meta.align}
                            onCommit={(v) => onCellEdit(row.original, col.id, v)}
                          >
                            {content}
                          </EditableCell>
                        ) : col.id === SELECT_ID ? (
                          <span className="inline-flex translate-y-[3px]">{content}</span>
                        ) : (
                          content
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        pageIndex={pagination.pageIndex}
        pageCount={table.getPageCount()}
        pageSize={pagination.pageSize}
        totalRows={filteredCount}
        onPageChange={(i) => table.setPageIndex(i)}
        onPageSizeChange={(n) => table.setPagination({ pageIndex: 0, pageSize: n })}
      />
    </div>
  )
}
