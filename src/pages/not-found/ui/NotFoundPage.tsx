import { Link } from 'react-router'
import { useT } from '@/shared/i18n'
import { messages } from './messages'

/** Shown for any address the app does not know. */
export function NotFoundPage() {
  const t = useT(messages)
  return (
    <div className="flex flex-col items-start gap-4 py-12">
      <h1 className="text-3xl font-semibold">{t.title}</h1>
      <p className="text-muted">{t.hint}</p>
      <Link to="/" className="font-medium text-brass underline underline-offset-4">
        {t.home}
      </Link>
    </div>
  )
}
