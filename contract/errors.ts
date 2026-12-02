/**
 * The one error type both sides use.
 *
 * `status` and `code` let code branch on what went wrong; `message` is ready to show to the
 * user. The API's services throw it and the error handler turns it into a response; the app's
 * HTTP client turns that response back into the same class, so components never parse bodies.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, unknown>

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}
