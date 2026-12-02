import { DrizzleQueryError } from 'drizzle-orm/errors'
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { z } from 'zod'
import { ApiError } from '@contract/errors'

/**
 * Turns any error into the API's error body. `ApiError`s keep their status, code and message;
 * anything else is logged and answered with a generic 500, so internals never reach the client.
 */
export function handleError(error: Error, c: Context) {
  if (error instanceof ApiError) {
    return c.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      error.status as ContentfulStatusCode,
    )
  }
  console.error(forLog(error))
  return c.json(
    {
      error: {
        code: 'internal_error',
        message: 'Something went wrong on our side. Try again in a moment.',
      },
    },
    500,
  )
}

/**
 * What to log for an unexpected error. A failed query's own message lists its parameters, which
 * can be emails and password hashes, so only the query text and the driver's message are kept.
 */
function forLog(error: Error): unknown {
  if (!(error instanceof DrizzleQueryError)) return error
  const cause = error.cause as { code?: unknown; message?: unknown } | undefined
  return `Failed query: ${error.query}\ncause: ${String(cause?.code ?? '')} ${String(cause?.message ?? '')}`
}

/** Parses `value` with `schema`, or throws a 400 that names the first problem and lists all. */
export function validate<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const issues = result.error.issues.map((issue) => ({ path: issue.path, message: issue.message }))
  const first = issues[0]
  const where = first?.path.length ? `${first.path.join('.')}: ` : ''
  throw new ApiError(400, 'validation_error', `${where}${first?.message ?? 'Invalid request.'}`, {
    issues,
  })
}

/** The JSON body checked against `schema`. A body that is not JSON is a 400 too. */
export async function readBody<T extends z.ZodType>(c: Context, schema: T): Promise<z.output<T>> {
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    throw new ApiError(400, 'validation_error', 'The request body is not valid JSON.')
  }
  return validate(schema, raw)
}
