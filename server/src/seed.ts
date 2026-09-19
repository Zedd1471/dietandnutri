import bcrypt from 'bcryptjs'
import QRCode from 'qrcode'
import { ClinicianModel } from './models/Clinician.js'
import { connectDb } from './db/connect.js'
import { env } from './config/env.js'
import { createTotp } from './lib/totp.js'

async function seed() {
  const connected = await connectDb()
  if (!connected) {
    console.error('Seed aborted — MONGODB_URI is not set or unreachable.')
    process.exit(1)
  }
  const email = env.clinicianEmail.toLowerCase()

  const existing = await ClinicianModel.findOne({ email })
  if (existing) {
    // If no TOTP secret exists, generate one now
    if (!existing.totpSecret) {
      const { secret, uri } = createTotp(email)
      existing.totpSecret = secret
      await existing.save()

      console.log('\n=== Google Authenticator Setup ===\n')
      console.log('Scan this QR code with Google Authenticator:\n')
      const qrDataUrl = await QRCode.toString(uri, { type: 'terminal', small: true })
      console.log(qrDataUrl)
      console.log(`\nManual entry key: ${secret}`)
      console.log(`\nURI: ${uri}\n`)
      console.log('==================================\n')
    } else {
      console.log(`Clinician ${email} already has TOTP configured.`)
      console.log(`To regenerate, delete the totpSecret field in MongoDB and re-run this script.`)
    }
  } else {
    const { secret, uri } = createTotp(email)

    await ClinicianModel.create({
      email,
      name: 'Clinical Team',
      role: 'dietitian',
      passwordHash: await bcrypt.hash(env.clinicianPassword, 10),
      totpSecret: secret,
    })

    console.log('\n=== Google Authenticator Setup ===\n')
    console.log('Scan this QR code with Google Authenticator:\n')
    const qrDataUrl = await QRCode.toString(uri, { type: 'terminal', small: true })
    console.log(qrDataUrl)
    console.log(`\nManual entry key: ${secret}`)
    console.log(`\nURI: ${uri}\n`)
    console.log('==================================\n')
    console.log(`Seeded clinician ${email} with TOTP enabled.`)
  }
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
