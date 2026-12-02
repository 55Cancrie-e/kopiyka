import type { Category } from '@/entities/category'
import type { Transaction, TransactionInput, TransactionType } from '@/entities/transaction'
import { isValidIsoDate } from '@/shared/lib/dates'
import { parseAmount, toAmountInput } from '@/shared/lib/money'

const COLUMNS = ['date', 'type', 'category', 'amount', 'note'] as const
const REQUIRED_COLUMNS = ['date', 'type', 'category', 'amount'] as const
const MAX_NOTE_LENGTH = 120

// Spreadsheet apps treat cells starting with these characters as formulas, so such cells get
// a leading apostrophe on export. Values that already look like that get one more, which keeps
// export and import symmetric.
const NEEDS_GUARD = /^'*[=+\-@\t\r]/
const GUARDED = /^'+[=+\-@\t\r]/

function escapeCell(value: string): string {
  const safe = NEEDS_GUARD.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

function unescapeFormula(value: string): string {
  return GUARDED.test(value) ? value.slice(1) : value
}

export function transactionsToCsv(
  transactions: Transaction[],
  categoriesById: Map<string, Category>,
): string {
  const rows = transactions.map((t) =>
    [
      t.date,
      t.type,
      categoriesById.get(t.categoryId)?.name ?? '',
      toAmountInput(t.amount),
      t.note,
    ].map(escapeCell),
  )
  return [COLUMNS.join(','), ...rows.map((row) => row.join(','))].join('\n') + '\n'
}

export interface CsvRow {
  /** 1-based line number where the row starts, for error messages. */
  line: number
  cells: string[]
  /** The file ended inside quotes, so this row swallowed everything after the opening quote. */
  unclosedQuote?: true
}

/** A small RFC 4180 parser: quoted fields, escaped quotes, commas and newlines inside quotes. */
export function parseCsvRows(text: string): CsvRow[] {
  const rows: CsvRow[] = []
  let cells: string[] = []
  let cell = ''
  let inQuotes = false
  let line = 1
  let rowStart = 1

  const endRow = () => {
    cells.push(cell)
    if (cells.some((value) => value.trim() !== '')) rows.push({ line: rowStart, cells })
    cells = []
    cell = ''
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!

    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') {
        inQuotes = false
      } else {
        if (char === '\n') line++
        cell += char
      }
      continue
    }

    if (char === '"' && cell === '') {
      inQuotes = true
    } else if (char === ',') {
      cells.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      endRow()
      line++
      rowStart = line
    } else {
      cell += char
    }
  }

  if (inQuotes) {
    cells.push(cell)
    rows.push({ line: rowStart, cells, unclosedQuote: true })
  } else if (cell !== '' || cells.length > 0) {
    endRow()
  }
  return rows
}

export interface CsvImportResult {
  items: TransactionInput[]
  /** Rows that were skipped, with the reason. */
  errors: { line: number; message: string }[]
  /** Why the whole file was refused, when it was. */
  failure?: string
}

export function parseTransactionsCsv(text: string, categories: Category[]): CsvImportResult {
  const rows = parseCsvRows(text.replace(/^﻿/, ''))
  const last = rows.at(-1)
  if (last?.unclosedQuote) {
    return { items: [], errors: [], failure: `Line ${last.line} has a quote that is never closed.` }
  }
  const [header, ...body] = rows
  if (!header) return { items: [], errors: [{ line: 1, message: 'The file is empty.' }] }

  const columnIndex = new Map(header.cells.map((name, index) => [name.trim().toLowerCase(), index]))
  const missing = REQUIRED_COLUMNS.filter((name) => !columnIndex.has(name))
  if (missing.length > 0) {
    return {
      items: [],
      errors: [{ line: header.line, message: `Missing columns: ${missing.join(', ')}.` }],
    }
  }

  const categoryByKey = new Map(categories.map((c) => [`${c.type}:${c.name.toLowerCase()}`, c]))
  const items: TransactionInput[] = []
  const errors: CsvImportResult['errors'] = []

  for (const row of body) {
    const read = (column: (typeof COLUMNS)[number]) => {
      const index = columnIndex.get(column)
      return index === undefined ? '' : (row.cells[index] ?? '').trim()
    }

    const fail = (message: string) => errors.push({ line: row.line, message })

    const type = read('type').toLowerCase()
    if (type !== 'income' && type !== 'expense') {
      fail('Type must be "income" or "expense".')
      continue
    }

    const date = read('date')
    if (!isValidIsoDate(date)) {
      fail(`Date "${date}" should look like 2026-11-30.`)
      continue
    }

    const amount = parseAmount(read('amount'))
    if (amount === null) {
      fail(`Amount "${read('amount')}" should be a positive number like 120.50.`)
      continue
    }

    const note = unescapeFormula(read('note'))
    if (/[\r\n]/.test(note)) {
      // The app never writes line breaks into notes; a pair of stray quotes joins rows like this.
      fail('The note runs over several lines. Check this row for a stray quote.')
      continue
    }
    if (note.length > MAX_NOTE_LENGTH) {
      fail(`The note is longer than ${MAX_NOTE_LENGTH} characters.`)
      continue
    }

    const categoryName = unescapeFormula(read('category'))
    const category = categoryByKey.get(`${type}:${categoryName.toLowerCase()}`)
    if (!category) {
      fail(`There is no ${type} category called "${categoryName}".`)
      continue
    }

    items.push({
      type: type satisfies TransactionType,
      amount,
      categoryId: category.id,
      date,
      note,
    })
  }

  return { items, errors }
}
