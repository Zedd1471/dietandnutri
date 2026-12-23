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
  const email = env.clinicianEmail.toLowerCase()

  const existing = await ClinicianModel.findOne({ email })
  if (existing) {
    console.log(`Clinician ${email} already exists.`)
  } else {
    await ClinicianModel.create({
      email,
      name: 'Zainab Hamasani',
      role: 'dietitian',
      passwordHash: await bcrypt.hash(env.clinicianPassword, 10),
    })
    console.log(`Seeded clinician ${email}.`)
    console.log('Run the web setup at /admin/setup to configure Google Authenticator.')
  }
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
