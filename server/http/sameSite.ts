import { createMiddleware } from 'hono/factory'
import { ApiError } from '@contract/errors'

const WRITES = new Set(['POST', 'PUT', 'PATCH'])

/**
 * Keeps other websites from acting with the visitor's cookie (CSRF). Browsers mark requests from
 * another site with `Sec-Fetch-Site: cross-site`, and a plain HTML form cannot send
 * `application/json` without a CORS preflight, which the API never allows. So: refuse anything
 * marked cross-site, and accept writes only as JSON.
 */
export const sameSiteOnly = createMiddleware(async (c, next) => {
  if (c.req.header('sec-fetch-site') === 'cross-site') {
    throw new ApiError(403, 'forbidden', 'Requests from other websites are not allowed.')
  }
  const type = c.req.header('content-type') ?? ''
  if (WRITES.has(c.req.method) && !type.toLowerCase().startsWith('application/json')) {
    throw new ApiError(400, 'validation_error', 'Send the request body as JSON.')
  }
  await next()
})
