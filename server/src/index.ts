import { createApp } from './app.js'
import { connectDb } from './db/connect.js'
import { env, hasMongo } from './config/env.js'

async function main() {
  if (hasMongo) {
    const connected = await connectDb()
    if (!connected) {
      console.warn('[boot] Database unavailable — data routes will return 503; the server still boots.')
    }
  } else {
    console.warn('[boot] MONGODB_URI not set — starting in sandbox mode (no persistence).')
  }

  const app = createApp()
  app.listen(env.port, () => {
    console.log(`[boot] Diet & NutriPlus API listening on http://localhost:${env.port}`)
  })
}

main().catch((err) => {
  console.error('[boot] fatal', err)
  process.exit(1)
})
