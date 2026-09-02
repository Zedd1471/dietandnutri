import mongoose from 'mongoose'
import { env, hasMongo } from '../config/env.js'

export async function connectDb(): Promise<boolean> {
  if (!hasMongo) return false
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 })
    console.log('[db] connected to MongoDB')
    return true
  } catch (err) {
    console.error('[db] MongoDB connection failed:', (err as Error).message)
    return false
  }
}

export function isDbReady(): boolean {
  return mongoose.connection.readyState === 1
}
