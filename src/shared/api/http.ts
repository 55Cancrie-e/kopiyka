import { getLanguage } from '@/shared/i18n/language'
import type { z } from 'zod'
import { apiErrorBodySchema, type Session, sessionSchema } from '@contract/api'
import { todayIso } from '@contract/dates'
import { ApiError } from '@contract/errors'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

interface RequestOptions {
  query?: URLSearchParams | Record<string, string>
  body?: unknown
}

const NETWORK_ERROR = "Can't reach the server. Check your connection and try again."
const NOT_SAVED = "Your session ended, so this wasn't saved."
const UNEXPECTED_ANSWER = 'The server sent an unexpected answer.'

/** `/api` on the page's own origin. Absolute, because the test environment has no base URL. */
function urlFor(path: string, query?: RequestOptions['query']) {
  const url = new URL(`/api${path}`, globalThis.location?.origin ?? 'http://localhost')
  if (query) url.search = new URLSearchParams(query).toString()
  return url.toString()
}

async function send(method: Method, path: string, { query, body }: RequestOptions) {
  try {
    return await fetch(urlFor(path, query), {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network_error', NETWORK_ERROR)
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const parsed = apiErrorBodySchema.safeParse(await response.json().catch(() => null))
  if (parsed.success) {
    const { code, message, details } = parsed.data.error
    return new ApiError(response.status, code, message, details)
  }
  return new ApiError(response.status, 'internal_error', UNEXPECTED_ANSWER)
}

const renewedListeners = new Set<(session: Session) => void>()
let renewing: Promise<void> | undefined

/**
 * Runs `listener` with the new session after an ended one was replaced, so the app can drop
 * everything loaded before: it belongs to the old user. Returns a function that removes it.
 */
export function onSessionRenewed(listener: (session: Session) => void): () => void {
  renewedListeners.add(listener)
  return () => renewedListeners.delete(listener)
}

/** One renewal at a time: parallel requests that all hit an ended session share it. */
function renewSession(): Promise<void> {
  renewing ??= startSession()
    .then((session) => {
      for (const listener of renewedListeners) listener(session)
    })
    .finally(() => {
      renewing = undefined
    })
  return renewing
}

/** Starts or resumes the visitor's session; the server sets the cookie. A new guest gets demo data in the current language. */
export function startSession() {
  return request('POST', '/session', sessionSchema, {
    body: { today: todayIso(), language: getLanguage() },
  })
}

/**
 * Calls the API and returns its JSON, checked against `schema` (nothing for 204). Error answers,
 * and answers that do not match the schema, become `ApiError`. When
 * the session has ended (`401 no_session`, e.g. a tab left open for weeks) it starts a new
 * session, shared with any other request that hit the same wall, and repeats a read once. A
 * write is not repeated: it was meant for the old user, not the new guest.
 */
export async function request<T>(
  method: Method,
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  let response = await send(method, path, options)
  if (response.status === 401 && path !== '/session') {
    const error = await toApiError(response)
    if (error.code !== 'no_session') throw error
    await renewSession()
    if (method !== 'GET') throw new ApiError(401, 'no_session', NOT_SAVED)
    response = await send(method, path, options)
  }
  if (!response.ok) throw await toApiError(response)
  const body: unknown =
    response.status === 204 ? undefined : await response.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new ApiError(response.status, 'internal_error', UNEXPECTED_ANSWER)
  return parsed.data
}
