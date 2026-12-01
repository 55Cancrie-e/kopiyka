/**
 * The one error type the UI sees from the data layer.
 *
 * `status` and `code` let code branch on what went wrong; `message` is ready to show to the
 * user. Today the fake backend in `src/server` throws it; once there is a real API, the HTTP
 * client turns error responses into the same class, so components do not change.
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
