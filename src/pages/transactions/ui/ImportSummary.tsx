import type { CsvImportResult } from '../lib/csv'

const MAX_ERRORS_SHOWN = 8

/** The outcome of a CSV import: how many rows came in and which were skipped, or why it failed. */
export type ImportReport =
  | { kind: 'done'; imported: number; errors: CsvImportResult['errors'] }
  | { kind: 'failed'; message: string }

/** Shown in the dialog after an import. Lists up to eight skipped lines with the reason. */
export function ImportSummary({ report }: { report: ImportReport }) {
  if (report.kind === 'failed') {
    return <p className="text-expense">Nothing was imported. {report.message}</p>
  }

  const { imported, errors } = report
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-base">
        {imported === 0
          ? 'Nothing was imported.'
          : `Imported ${imported} ${imported === 1 ? 'transaction' : 'transactions'}.`}
      </p>
      {errors.length > 0 && (
        <>
          <p className="text-muted">
            Skipped {errors.length} {errors.length === 1 ? 'row' : 'rows'}:
          </p>
          <ul className="flex flex-col gap-1 rounded-lg bg-sunken p-3">
            {errors.slice(0, MAX_ERRORS_SHOWN).map((error) => (
              <li key={error.line}>
                <span className="font-medium">Line {error.line}:</span> {error.message}
              </li>
            ))}
            {errors.length > MAX_ERRORS_SHOWN && (
              <li className="text-muted">and {errors.length - MAX_ERRORS_SHOWN} more</li>
            )}
          </ul>
          <p className="text-muted">
            Expected columns: date, type, category, amount, note. Categories must already exist.
          </p>
        </>
      )}
    </div>
  )
}
