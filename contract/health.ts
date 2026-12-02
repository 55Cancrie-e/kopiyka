import { z } from 'zod'

/** What `GET /api/health` answers. Lives in the contract so both sides can read it. */
export const healthSchema = z.object({
  ok: z.boolean(),
  database: z.enum(['not-configured', 'reachable', 'unreachable']),
})

export type Health = z.infer<typeof healthSchema>
