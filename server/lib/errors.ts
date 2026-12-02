import { ApiError } from '@contract/errors'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True for a uuid. Ids from the outside are checked before they reach a uuid column. */
export const isUuid = (value: string) => UUID.test(value)

/** The 404 every service answers for an id the user does not own (or that is not an id). */
export const notFound = (what: string) =>
  new ApiError(404, 'not_found', `This ${what} doesn't exist or was deleted.`)

/** The 401 for a missing, unknown or expired session; the client starts a new one and retries. */
export const noSession = () =>
  new ApiError(401, 'no_session', 'Your session has ended. Reload the page to start again.')

/** Postgres error codes the services turn into answers. */
export const UNIQUE_VIOLATION = '23505'
export const FOREIGN_KEY_VIOLATION = '23503'

/** The Postgres error code behind a failed query. Drizzle wraps the driver's error in its own. */
export function postgresCode(error: unknown): string | undefined {
  const source = error instanceof Error && error.cause !== undefined ? error.cause : error
  const code = (source as { code?: unknown } | null)?.code
  return typeof code === 'string' ? code : undefined
}
