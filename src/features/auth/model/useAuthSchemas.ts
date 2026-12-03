import { useMemo } from 'react'
import { makeAuthSchemas } from '@contract/auth'
import { useT } from '@/shared/i18n'
import { messages } from './messages'

/** The auth schemas with their messages in the current language. */
export function useAuthSchemas() {
  const t = useT(messages)
  return useMemo(() => makeAuthSchemas(t.validation), [t])
}
