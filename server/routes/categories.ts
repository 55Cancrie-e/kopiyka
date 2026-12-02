import type { Hono } from 'hono'
import { categoryInputSchema } from '@contract/domain'
import type { AppEnv } from '../http/env'
import { readBody } from '../http/errors'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categories'

/** `/categories`: the user's categories with usage counts, and changes to them. */
export function categoriesRoutes(router: Hono<AppEnv>) {
  return router
    .get('/', async (c) => c.json(await listCategories(c.get('db'), c.get('userId'))))
    .post('/', async (c) => {
      const input = await readBody(c, categoryInputSchema)
      return c.json(await createCategory(c.get('db'), c.get('userId'), input), 201)
    })
    .put('/:id', async (c) => {
      const input = await readBody(c, categoryInputSchema)
      return c.json(await updateCategory(c.get('db'), c.get('userId'), c.req.param('id'), input))
    })
    .delete('/:id', async (c) => {
      await deleteCategory(c.get('db'), c.get('userId'), c.req.param('id'))
      return c.body(null, 204)
    })
}
