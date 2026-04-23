/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║         ReflectoScan AI — Central Environment Config            ║
 * ║  All API keys live here. Never commit the actual .env file!     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * DEVELOPER QUICKSTART — How to get each key:
 * ────────────────────────────────────────────
 *
 * 1. MONGODB_ATLAS_URI
 *    → Go to: https://cloud.mongodb.com
 *    → Sign up / Log in → Create a free "M0 Sandbox" cluster
 *    → Click "Connect" → "Connect your application"
 *    → Copy the connection string (looks like mongodb+srv://...)
 *    → Replace <password> with your DB user password
 *    → Paste into MONGODB_ATLAS_URI below
 *
 * 2. JWT_SECRET
 *    → This is yours to invent! Use a strong random string.
 *    → Quick generate via terminal: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
 *    → Paste the 128-char hex string here. Keep it SECRET.
 *
 * 3. GOOGLE_MAPS_API_KEY
 *    → Go to: https://console.cloud.google.com
 *    → Create a new project (e.g., "ReflectoScan")
 *    → APIs & Services → Enable APIs → Enable "Maps JavaScript API" + "Geocoding API"
 *    → APIs & Services → Credentials → "Create Credentials" → API Key
 *    → Restrict the key to your domain for production safety
 *    → Paste here
 *
 * 4. OPENWEATHERMAP_API_KEY
 *    → Go to: https://openweathermap.org/api
 *    → Sign up for free → Navigate to "API keys" in your profile
 *    → Copy the default key (or generate a new one)
 *    → Free tier gives 60 calls/min — plenty for this app
 *    → Paste here
 *
 * 5. CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET
 *    → Go to: https://cloudinary.com → Sign up for free
 *    → From the Dashboard, copy: Cloud Name, API Key, API Secret
 *    → Used for storing sign/marking inspection photos
 *    → Paste all three below
 *
 * 6. PORT
 *    → Default: 5001. Change only if that port is busy on your machine.
 */

import dotenv from 'dotenv'
dotenv.config()

// -- Validate that nothing critical is missing before the server boots --
const requiredEnvKeys = [
  'MONGODB_ATLAS_URI',
  'JWT_SECRET',
  'GOOGLE_MAPS_API_KEY',
]

requiredEnvKeys.forEach((envKey) => {
  if (!process.env[envKey]) {
    console.warn(
      `⚠️  [envConfig] Missing env var: ${envKey}. Some features may not work.`,
    )
  }
})

const reflectoConfig = {
  // ── Server ──────────────────────────────────────────────────────────
  port: process.env.PORT || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',

  // ── Database ─────────────────────────────────────────────────────────
  mongoUri:
    process.env.MONGODB_ATLAS_URI || 'mongodb://localhost:27017/reflectoscan',

  // ── Auth ─────────────────────────────────────────────────────────────
  jwtSecret: process.env.JWT_SECRET || 'local-dev-secret-replace-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // ── Google Maps (frontend uses this via Vite proxy) ───────────────────
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',

  // ── OpenWeatherMap (for live weather multipliers) ─────────────────────
  weatherApiKey: process.env.OPENWEATHERMAP_API_KEY || '',
  weatherBaseUrl: 'https://api.openweathermap.org/data/2.5',

  // ── Cloudinary (inspection image storage) ────────────────────────────
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  // ── Safety Thresholds (IRC 67 / IRC 35 standards) ────────────────────
  safetyThresholds: {
    signBoard: {
      safeMin: 250, // cd/lx/m² — Green zone
      warningMin: 150, // cd/lx/m² — Yellow zone
      // Below 150 → Red: Immediate Replacement Required
    },
    pavementMarking: {
      safeMin: 100,
      warningMin: 50,
    },
    roadStud: {
      safeMin: 300,
      warningMin: 180,
    },
  },
}

export default reflectoConfig
