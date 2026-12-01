/** Columns of the administration catalogue table, shared by the rows and their loading skeleton. */
import type { AdminKind } from './admin'

/** Width of the action column ("Edit" or "Restore"). */
const ACTION_COLUMN = '7.5rem'
/** Width of the "⋮" column an archive adds. */
const MORE_COLUMN = '2.5rem'

/** What a list changes in the columns of its table. */
interface RowColumnOptions {
  /** A work list that holds a draft shows what each lacks. */
  hasPublication?: boolean
  /** An archive adds the "⋮" column. */
  hasArchive?: boolean
}

/** Heading keys (`admin.col.*`) of the table of a kind. */
export function adminColumnNames(kind: AdminKind, options: RowColumnOptions = {}): string[] {
  if (kind !== 'works') return ['name', 'kindLabel', 'works']
  const base = ['work', 'typeFormat', 'author', 'status']
  return options.hasPublication ? [...base, 'publication'] : base
}

/** CSS grid columns of a row of a kind: its cells, then the action. */
export function adminGridColumns(kind: AdminKind, options: RowColumnOptions = {}): string {
  const action = options.hasArchive ? `${ACTION_COLUMN} ${MORE_COLUMN}` : ACTION_COLUMN
  if (kind !== 'works') return `minmax(0, 3fr) minmax(0, 1fr) minmax(0, 1fr) ${action}`
  const publication = options.hasPublication ? ' minmax(0, 1.8fr)' : ''
  return `minmax(0, 3fr) minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1fr)${publication} ${action}`
}
