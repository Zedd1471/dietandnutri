import type { Request, Response } from 'express'
import { createApp } from '../server/src/app.js'
import { connectDb, isDbReady } from '../server/src/db/connect.js'
import { hasMongo } from '../server/src/config/env.js'

const app = createApp()

let connecting: Promise<boolean> | null = null

export default async function handler(req: Request, res: Response) {
  if (hasMongo && !isDbReady()) {
    connecting ??= connectDb().finally(() => {
      connecting = null
    })
    await connecting
  }
  app(req, res)
}
