import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Category } from '@/entities/category'
import { type Transaction, useImportTransactions } from '@/entities/transaction'
import { todayIso } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { parseTransactionsCsv, transactionsToCsv } from '../lib/csv'
import { type ImportReport, ImportSummary } from './ImportSummary'

const MAX_FILE_BYTES = 2 * 1024 * 1024

interface Props {
  /** What is currently visible, so "Export" matches the filters. */
  transactions: Transaction[]
  categories: Category[]
  categoriesById: Map<string, Category>
  /** Import needs the categories to match names, so it waits until they have loaded. */
  canImport: boolean
}

/**
 * Import and Export CSV buttons. Export downloads what the filters show; import adds rows whose
 * category already exists and reports the rows it skipped.
 */
export function CsvActions({ transactions, categories, categoriesById, canImport }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const importTransactions = useImportTransactions()
  const [report, setReport] = useState<ImportReport | null>(null)

  const exportCsv = () => {
    // The BOM helps Excel recognise UTF-8, so Cyrillic notes survive.
    const csv = '﻿' + transactionsToCsv(transactions, categoriesById)
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `kopiyka-${todayIso()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      setReport({ kind: 'failed', message: 'The file is larger than 2 MB.' })
      return
    }
    const { items, errors } = parseTransactionsCsv(await file.text(), categories)
    if (items.length === 0) {
      setReport({ kind: 'done', imported: 0, errors })
      return
    }
    importTransactions.mutate(items, {
      onSuccess: (created) => setReport({ kind: 'done', imported: created.length, errors }),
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
      <Button onClick={exportCsv} disabled={transactions.length === 0}>
        <Download className="size-4" aria-hidden />
        Export CSV
      </Button>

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
