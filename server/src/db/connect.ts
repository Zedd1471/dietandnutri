import dns from 'node:dns'
import mongoose from 'mongoose'
import { env, hasMongo } from '../config/env.js'

// Ensure SRV record resolution works even when the local DNS
// cannot resolve MongoDB Atlas SRV records (common on some ISPs).
try { dns.setServers(['8.8.8.8', '1.1.1.1']) } catch { /* already set */ }

export async function connectDb(): Promise<boolean> {
  if (!hasMongo) return false
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 })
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
