import { getRequestListener } from '@hono/node-server'
import { app } from './app'

/** Node (req, res) entry for the Vercel Function. */
export default getRequestListener(app.fetch)
