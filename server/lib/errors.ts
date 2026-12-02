import { ApiError } from '@contract/errors'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True for a uuid. Ids from the outside are checked before they reach a uuid column. */
export const isUuid = (value: string) => UUID.test(value)

/** The 404 every service answers for an id the user does not own (or that is not an id). */
export const notFound = (what: string) =>
  new ApiError(404, 'not_found', `This ${what} doesn't exist or was deleted.`)
