import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'

const app = new Hono()

app.use('*', logger())
app.use('*', cors())

app.get('/api/health', (c) => c.json({ status: 'ok' }))

// Routes go here

export default app

Bun.serve({
  fetch: app.fetch,
  port: 3001,
})

console.log('[api] listening on :3001')
