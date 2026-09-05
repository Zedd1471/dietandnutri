import 'dotenv/config'

function required(name: string, fallback: string): string {
  return process.env[name] ?? fallback
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  mongoUri: (process.env.MONGODB_URI ?? '').trim(),
  jwtSecret: required('JWT_SECRET', 'change-me-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clinicianEmail: process.env.CLINICIAN_EMAIL ?? 'clinician@dietnutriplus.com',
  clinicianUsername: (process.env.CLINICIAN_USERNAME ?? 'admin').toLowerCase(),
  clinicianPassword: process.env.CLINICIAN_PASSWORD ?? 'dietplus-admin',
  paystackSecret: (process.env.PAYSTACK_SECRET ?? '').trim(),
  paystackCallbackUrl:
    process.env.PAYSTACK_CALLBACK_URL ?? 'http://localhost:5173/payment/callback',
  smtpUser: process.env.SMTP_USER ?? '',
  // Gmail displays App Passwords with spaces (xxxx xxxx xxxx xxxx) —
  // strip all whitespace so both formats work.
  smtpAppPassword: (process.env.SMTP_APP_PASSWORD ?? '').replace(/\s+/g, ''),
  notifyTo: process.env.NOTIFY_TO ?? '',
  aws: {
    region: process.env.AWS_REGION ?? '',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
    s3Bucket: process.env.S3_BUCKET ?? '',
    s3Prefix: process.env.S3_PDF_PREFIX ?? 'plans',
    sesSource: process.env.SES_SOURCE_EMAIL ?? '',
    deliveryTtlDays: Number(process.env.SES_DELIVERY_TTL_DAYS ?? 7),
  },
  lambdaUrl: process.env.LAMBDA_URL ?? '',
}

export const hasMongo = Boolean(env.mongoUri)
export const hasPaystack = Boolean(env.paystackSecret)
export const hasAws = Boolean(
  env.aws.region && env.aws.accessKeyId && env.aws.secretAccessKey && env.aws.s3Bucket,
)
