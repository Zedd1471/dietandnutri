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
  const existing = await ClinicianModel.findOne({ email: env.clinicianEmail.toLowerCase() })
  if (existing) {
    console.log(`Clinician ${env.clinicianEmail} already exists.`)
  } else {
    await ClinicianModel.create({
      email: env.clinicianEmail.toLowerCase(),
      name: 'Clinical Team',
      role: 'dietitian',
      passwordHash: await bcrypt.hash(env.clinicianPassword, 10),
    })
    console.log(`Seeded clinician ${env.clinicianEmail}.`)
  }
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
