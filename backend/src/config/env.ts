import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const bool = (def: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : ['true', '1', 'yes'].includes(v.toLowerCase())));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  TRUST_PROXY: bool(false),
  FRONTEND_DIST: z.string().optional().default(''),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  // IANA time zone used for dates printed on receipts, e.g. Africa/Cairo.
  TIMEZONE: z
    .string()
    .default('UTC')
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat('en-GB', { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, 'must be a valid IANA time zone such as Africa/Cairo'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: bool(false),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default('IRON PULSE <no-reply@ironpulse.example>'),
});

// On Render, default the public URLs to the service's own address (RENDER_EXTERNAL_URL) when not set.
const renderUrl = process.env.RENDER_EXTERNAL_URL;
const parsed = schema.safeParse({
  ...process.env,
  ...(renderUrl && !process.env.FRONTEND_URL && { FRONTEND_URL: renderUrl }),
  ...(renderUrl && !process.env.API_PUBLIC_URL && { API_PUBLIC_URL: renderUrl }),
});
if (!parsed.success) {
  // Only variable names / messages are printed, never values.
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';

export const paths = {
  root: path.resolve(__dirname, '../..'),
  uploads: path.resolve(__dirname, '../../uploads'),
  receipts: path.resolve(__dirname, '../../storage/receipts'),
  defaultLogo: path.resolve(__dirname, '../../assets/logo.png'),
  fonts: path.resolve(__dirname, '../../assets/fonts'),
};
