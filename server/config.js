import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export const config = {
  rootDir,
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  allowedOrigins: (
    process.env.ALLOWED_ORIGINS ||
    'http://localhost:5173,http://127.0.0.1:4000,http://localhost:4000,https://localhost,capacitor://localhost'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  adminEmail: process.env.ADMIN_EMAIL || 'admin@saubhagyaemporium.in',
  adminPassword: process.env.ADMIN_PASSWORD || 'SaubhagyaAdmin#2026',
  adminName: process.env.ADMIN_NAME || 'Ananya Kulkarni',
  otpMode: process.env.OTP_MODE || 'development',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || 'saubhagya_dev_webhook_secret',
  dbPath: path.resolve(rootDir, process.env.DATABASE_PATH || './server/data/saubhagya.sqlite'),
};

export const isRazorpayLive = Boolean(config.razorpayKeyId && config.razorpayKeySecret);
