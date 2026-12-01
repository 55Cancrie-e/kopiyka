import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { apiClient } from '@/shared/api'
import { CURRENCIES } from '@/shared/lib/money'
import { THEMES, useSettings } from '@/shared/preferences'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'

const THEME_LABELS = { light: 'Light', dark: 'Dark', system: 'Match system' } as const

type ResetKind = 'demo' | 'empty'

const RESET_COPY: Record<ResetKind, { title: string; body: string; confirm: string }> = {
  demo: {
    title: 'Load demo data?',
    body: 'Your transactions and categories will be replaced with eight months of sample data.',
    confirm: 'Load demo data',
  },
  empty: {
    title: 'Clear all data?',
    body: 'All transactions and custom categories will be removed from this browser. The default categories stay. This cannot be undone.',
    confirm: 'Clear data',
  },
}

export function SettingsPage() {
  const { currency, theme, setCurrency, setTheme } = useSettings()
  const queryClient = useQueryClient()
  const [pending, setPending] = useState<ResetKind | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const reset = useMutation({
    mutationFn: (kind: ResetKind) => apiClient.data.reset({ withDemo: kind === 'demo' }),
    onSuccess: async (_, kind) => {
      await queryClient.invalidateQueries()
      setPending(null)
      setDone(kind === 'demo' ? 'Demo data loaded.' : 'All data cleared.')
    },
  })

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

      <Section title="Currency" description="Changes how amounts are shown. Nothing is converted.">
        <SegmentedControl
          name="currency"
          legend="Currency"
          hideLegend
          value={currency}
          onChange={setCurrency}
          options={CURRENCIES.map((value) => ({ value, label: value }))}
        />
      </Section>

      <Section title="Appearance">
        <SegmentedControl
          name="theme"
          legend="Theme"
          hideLegend
          value={theme}
          onChange={setTheme}
          options={THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))}
        />
      </Section>

      <Section
        title="Data"
        description="Everything is stored in this browser's local storage. Export a CSV from Transactions if you want a backup."
      >
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setPending('demo')}>Load demo data</Button>
          <Button variant="danger" onClick={() => setPending('empty')}>
            Clear all data
          </Button>
        </div>
        {done && (
          <p role="status" className="text-sm text-income">
            {done}
          </p>
        )}
      </Section>

      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={pending ? RESET_COPY[pending].title : ''}
      >
        {pending && (
          <div className="flex flex-col gap-5">
            <p className="text-muted">{RESET_COPY[pending].body}</p>
            {reset.error && (
              <p role="alert" className="text-sm text-expense">
                {reset.error.message}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button onClick={() => setPending(null)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={reset.isPending}
                onClick={() => {
                  setDone(null)
                  reset.mutate(pending)
                }}
              >
                {RESET_COPY[pending].confirm}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-6">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </section>
  )
}
