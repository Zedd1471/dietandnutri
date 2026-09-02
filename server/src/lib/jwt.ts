import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export interface ClinicianPayload {
  sub: string
  email: string
  name: string
}

export function signToken(payload: ClinicianPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  })
}

export function verifyToken(token: string): ClinicianPayload {
  return jwt.verify(token, env.jwtSecret) as ClinicianPayload
}
