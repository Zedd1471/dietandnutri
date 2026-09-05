import bcrypt from 'bcryptjs'
import { ClinicianModel } from './models/Clinician.js'
import { connectDb } from './db/connect.js'
import { env } from './config/env.js'

async function seed() {
  const connected = await connectDb()
  if (!connected) {
    console.error('Seed aborted — MONGODB_URI is not set or unreachable.')
    process.exit(1)
  }
  const username = env.clinicianUsername
  const email = env.clinicianEmail.toLowerCase()

  const existing = await ClinicianModel.findOne({ $or: [{ username }, { email }] })
  if (existing) {
    // Migrate older records that predate username login; never reset the password.
    let changed = false
    if (existing.username !== username) {
      existing.username = username
      changed = true
    }
    if (existing.email !== email) {
      existing.email = email
      changed = true
    }
    if (changed) await existing.save()
    console.log(`Clinician ${username} already exists.`)
  } else {
    await ClinicianModel.create({
      username,
      email,
      name: 'Clinical Team',
      role: 'dietitian',
      passwordHash: await bcrypt.hash(env.clinicianPassword, 10),
    })
    console.log(`Seeded clinician ${username}.`)
  }
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
