import type { Hono } from 'hono'
import { z } from 'zod'
import { transactionInputSchema } from '@contract/domain'
import { parseFilters } from '@contract/filters'
import type { AppEnv } from '../http/env'
import { readBody } from '../http/errors'
import {
  createTransaction,
  deleteTransaction,
  exportTransactions,
  importTransactions,
  listTransactions,
  updateTransaction,
} from '../services/transactions'

const filtersOf = (url: string) => parseFilters(new URL(url).searchParams)

/** `/transactions`: filtered pages, export, import and changes to single transactions. */
export function transactionsRoutes(router: Hono<AppEnv>) {
  return router
    .get('/', async (c) =>
      c.json(await listTransactions(c.get('db'), c.get('userId'), filtersOf(c.req.url))),
    )
    .get('/export', async (c) =>
      c.json(await exportTransactions(c.get('db'), c.get('userId'), filtersOf(c.req.url))),
    )
    .post('/import', async (c) => {
      const inputs = await readBody(c, z.array(transactionInputSchema))
      return c.json(await importTransactions(c.get('db'), c.get('userId'), inputs))
    })
    .post('/', async (c) => {
      const input = await readBody(c, transactionInputSchema)
      return c.json(await createTransaction(c.get('db'), c.get('userId'), input), 201)
    })
    .put('/:id', async (c) => {
      const input = await readBody(c, transactionInputSchema)
      return c.json(await updateTransaction(c.get('db'), c.get('userId'), c.req.param('id'), input))
    })
    .delete('/:id', async (c) => {
      await deleteTransaction(c.get('db'), c.get('userId'), c.req.param('id'))
      return c.body(null, 204)
    })
}
