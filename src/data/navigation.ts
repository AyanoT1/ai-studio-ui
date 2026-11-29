import type { SavedPrompt } from '@/types/studio'

export type CatalogCategory =
  | 'All'
  | 'Buttons & Actions'
  | 'Inputs & Forms'
  | 'Overlays & Modals'
  | 'Feedback & Status'
  | 'Data & Layout'
  | 'Charts'

export type LibraryCategory = 'All' | SavedPrompt['category']

export interface SubNavItem<T extends string = string> {
  id: T
  label: string
  icon: string
}

export const CATALOG_SUBNAV: SubNavItem<CatalogCategory>[] = [
  { id: 'All', label: 'All components', icon: 'apps' },
  { id: 'Buttons & Actions', label: 'Buttons & Actions', icon: 'smart_button' },
  { id: 'Inputs & Forms', label: 'Inputs & Forms', icon: 'edit_note' },
  { id: 'Overlays & Modals', label: 'Overlays & Modals', icon: 'layers' },
  { id: 'Feedback & Status', label: 'Feedback & Status', icon: 'notifications' },
  { id: 'Data & Layout', label: 'Data & Layout', icon: 'table_chart' },
  { id: 'Charts', label: 'Charts', icon: 'monitoring' },
]

/** Number of source-owned primitives in src/components/ui (counted at build time). */
export const UI_COMPONENT_COUNT: number = __UI_COMPONENT_COUNT__

export const LIBRARY_SUBNAV: SubNavItem<LibraryCategory>[] = [
  { id: 'All', label: 'All prompts', icon: 'folder_open' },
  { id: 'Chat', label: 'Chat', icon: 'chat_bubble_outline' },
  { id: 'Code', label: 'Code', icon: 'code' },
  { id: 'Structured', label: 'Structured', icon: 'data_object' },
  { id: 'Reasoning', label: 'Reasoning', icon: 'psychology' },
]

/** Static counts for sidebar badges so App never eagerly imports full preset bodies. */
export const LIBRARY_CATEGORY_COUNTS: Record<LibraryCategory, number> = {
  All: 4,
  Chat: 1,
  Code: 1,
  Structured: 1,
  Reasoning: 1,
}
