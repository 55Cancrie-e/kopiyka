import { describe, expect, it } from 'vitest'
import { ApiError } from './errors'

describe('ApiError', () => {
  it('keeps status, code, message and details', () => {
    const error = new ApiError(409, 'category_in_use', 'In use', { count: 2 })

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('ApiError')
    expect(error.status).toBe(409)
    expect(error.code).toBe('category_in_use')
    expect(error.message).toBe('In use')
    expect(error.details).toEqual({ count: 2 })
  })
})
