import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { MAX_EXPORT, MAX_IMPORT } from '@contract/api'
import type { TransactionFilters } from '@contract/filters'
import type { Category } from '@/entities/category'
import { useImportTransactions } from '@/entities/transaction'
import { apiClient } from '@/shared/api'
import { intlLocale, useErrorText, useLanguage, useT } from '@/shared/i18n'
import { todayIso } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { parseTransactionsCsv, transactionsToCsv } from '../lib/csv'
import { csvMessages } from '../lib/csvMessages'
import { type ImportReport, ImportSummary } from './ImportSummary'
import { messages } from './messages'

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
  const language = useLanguage()
  const t = useT(messages)
  const errorText = useErrorText()

  const exportCsv = async () => {
    setExporting(true)
    let exported
    try {
      exported = await apiClient.transactions.export(filters)
    } catch (error) {
      setNotice({
        title: t.exportFailed,
        message: t.nothingExported(errorText(error)),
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
        title: t.exportIncomplete,
        message: t.exportTruncated(MAX_EXPORT.toLocaleString(intlLocale(language))),
      })
    }
  }

  const importFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      setReport({ kind: 'failed', message: t.fileTooLarge })
      return
    }
    const { items, errors, failure } = parseTransactionsCsv(
      await file.text(),
      categories,
      csvMessages[language],
    )
    if (failure) {
      setReport({ kind: 'failed', message: failure })
      return
    }
    if (items.length === 0) {
      setReport({ kind: 'done', imported: 0, errors })
      return
    }
    // Checked here too so the limit reads in the user's language, with its number.
    if (items.length > MAX_IMPORT) {
      const max = MAX_IMPORT.toLocaleString(intlLocale(language))
      setReport({ kind: 'failed', message: t.tooManyRows(max) })
      return
    }
    importTransactions.mutate(items, {
      onSuccess: ({ imported }) => setReport({ kind: 'done', imported, errors }),
      onError: (error) => setReport({ kind: 'failed', message: errorText(error) }),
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
        {importTransactions.isPending ? t.importing : t.importCsv}
      </Button>
      <Button onClick={() => void exportCsv()} disabled={!canExport || exporting}>
        <Download className="size-4" aria-hidden />
        {exporting ? t.exporting : t.exportCsv}
      </Button>

      <Dialog open={notice !== null} onClose={() => setNotice(null)} title={notice?.title ?? ''}>
        <p role="alert" className={notice?.failed ? 'text-expense' : undefined}>
          {notice?.message}
        </p>
        <div className="mt-5 flex justify-end">
          <Button variant="primary" onClick={() => setNotice(null)}>
            {t.done}
          </Button>
        </div>
      </Dialog>

      <Dialog open={report !== null} onClose={() => setReport(null)} title={t.importFinished}>
        {report && <ImportSummary report={report} />}
        <div className="mt-5 flex justify-end">
          <Button variant="primary" onClick={() => setReport(null)}>
            {t.done}
          </Button>
        </div>
      </Dialog>
    </>
  )
}
