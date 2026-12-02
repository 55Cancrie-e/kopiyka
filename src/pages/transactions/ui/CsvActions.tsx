import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { MAX_EXPORT } from '@contract/api'
import type { TransactionFilters } from '@contract/filters'
import type { Category } from '@/entities/category'
import { useImportTransactions } from '@/entities/transaction'
import { apiClient } from '@/shared/api'
import { todayIso } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { parseTransactionsCsv, transactionsToCsv } from '../lib/csv'
import { type ImportReport, ImportSummary } from './ImportSummary'

const MAX_FILE_BYTES = 2 * 1024 * 1024

interface Notice {
  title: string
  message: string
  failed?: boolean
}

interface Props {
  /** The page's filters, so "Export" downloads every match, not just the visible page. */
  filters: TransactionFilters
  /** False when nothing matches the filters. */
  canExport: boolean
  categories: Category[]
  categoriesById: Map<string, Category>
  /** Import needs the categories to match names, so it waits until they have loaded. */
  canImport: boolean
}

/**
 * Import and Export CSV buttons. Export downloads what the filters show; import adds rows whose
 * category already exists and reports the rows it skipped.
 */
export function CsvActions({ filters, canExport, categories, categoriesById, canImport }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const importTransactions = useImportTransactions()
  const [report, setReport] = useState<ImportReport | null>(null)
  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  const exportCsv = async () => {
    setExporting(true)
    let exported
    try {
      exported = await apiClient.transactions.export(filters)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Try again in a moment.'
      setNotice({
        title: 'Export failed',
        message: `Nothing was exported. ${reason}`,
        failed: true,
      })
      return
    } finally {
      setExporting(false)
    }
    // The BOM helps Excel recognise UTF-8, so Cyrillic notes survive.
    const csv = '﻿' + transactionsToCsv(exported.transactions, categoriesById)
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `kopiyka-${todayIso()}.csv`
    link.click()
    URL.revokeObjectURL(url)
    if (exported.truncated) {
      setNotice({
        title: 'Export incomplete',
        message:
          `The file has the first ${MAX_EXPORT.toLocaleString('en-US')} matching transactions, ` +
          'in the current order. Narrow the filters to export the rest.',
      })
    }
  }

  const importFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      setReport({ kind: 'failed', message: 'The file is larger than 2 MB.' })
      return
    }
    const { items, errors, failure } = parseTransactionsCsv(await file.text(), categories)
    if (failure) {
      setReport({ kind: 'failed', message: failure })
      return
    }
    if (items.length === 0) {
      setReport({ kind: 'done', imported: 0, errors })
      return
    }
    importTransactions.mutate(items, {
      onSuccess: ({ imported }) => setReport({ kind: 'done', imported, errors }),
      onError: (error) => setReport({ kind: 'failed', message: error.message }),
    })
  }

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void importFile(file)
        }}
      />
      <Button
        onClick={() => fileInput.current?.click()}
        disabled={!canImport || importTransactions.isPending}
      >
        <Upload className="size-4" aria-hidden />
        {importTransactions.isPending ? 'Importing…' : 'Import CSV'}
      </Button>
      <Button onClick={() => void exportCsv()} disabled={!canExport || exporting}>
        <Download className="size-4" aria-hidden />
        {exporting ? 'Exporting…' : 'Export CSV'}
      </Button>

      <Dialog open={notice !== null} onClose={() => setNotice(null)} title={notice?.title ?? ''}>
        <p role="alert" className={notice?.failed ? 'text-expense' : undefined}>
          {notice?.message}
        </p>
        <div className="mt-5 flex justify-end">
          <Button variant="primary" onClick={() => setNotice(null)}>
            Done
          </Button>
        </div>
      </Dialog>

      <Dialog open={report !== null} onClose={() => setReport(null)} title="Import finished">
        {report && <ImportSummary report={report} />}
        <div className="mt-5 flex justify-end">
          <Button variant="primary" onClick={() => setReport(null)}>
            Done
          </Button>
        </div>
      </Dialog>
    </>
  )
}
