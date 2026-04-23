/**
 * server.js — ReflectoScan AI — Express Entry Point
 * MERN Backend: MongoDB + Express + Node.js
 */

import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import compression from 'compression'
import morgan from 'morgan'
import reflectoConfig from './config/envConfig.js'
import authRoutes from './routes/authRoutes.js'
import driveRoutes from './routes/driveRoutes.js'
import highwayRouter from './routes/maintenanceRoutes.js'

const reflectoApp = express()

// ── Security Middleware ────────────────────────────────────────────────
reflectoApp.use(helmet())
reflectoApp.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  }),
)

// ── Global API rate limiter ────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  message: { success: false, error: 'Too many requests, please slow down.' },
})
reflectoApp.use('/api/', globalLimiter)

// ── Body parsing + compression ─────────────────────────────────────────
reflectoApp.use(express.json({ limit: '5mb' }))
reflectoApp.use(express.urlencoded({ extended: true }))
reflectoApp.use(compression())

// ── HTTP logging (dev: colorized, prod: tiny) ─────────────────────────
reflectoApp.use(
  morgan(reflectoConfig.nodeEnv === 'development' ? 'dev' : 'tiny'),
)

// ── Health check (no auth needed) ────────────────────────────────────
reflectoApp.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'ReflectoScan AI API',
    timestamp: new Date().toISOString(),
    dbState:
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
})

// ── Mount routes ───────────────────────────────────────────────────────
reflectoApp.use('/api/v1/auth', authRoutes)
reflectoApp.use('/api/v1', driveRoutes)
reflectoApp.use('/api/v1', highwayRouter)

// ── 404 handler ───────────────────────────────────────────────────────
reflectoApp.use((req, res) => {
  res
    .status(404)
    .json({ success: false, error: `Route ${req.path} not found.` })
})

// ── Global error handler ──────────────────────────────────────────────
reflectoApp.use((err, req, res, _next) => {
  console.error('[GlobalErrorHandler]', err.stack)
  res.status(500).json({
    success: false,
    error: 'Something went wrong on the server.',
    detail: reflectoConfig.nodeEnv === 'development' ? err.message : undefined,
  })
})

// ── Connect to MongoDB, then start listening ──────────────────────────
const bootServer = async () => {
  try {
    await mongoose.connect(reflectoConfig.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    })
    console.log('✅  MongoDB connected:', mongoose.connection.host)

    reflectoApp.listen(reflectoConfig.port, () => {
      console.log(
        `🚀  ReflectoScan AI server running on port ${reflectoConfig.port}`,
      )
      console.log(`   ENV: ${reflectoConfig.nodeEnv}`)
    })
  } catch (dbConnectionError) {
    console.error('❌  MongoDB connection failed:', dbConnectionError.message)
    process.exit(1)
  }
}

bootServer()

// ── Graceful shutdown ─────────────────────────────────────────────────
process.on('SIGTERM', async () => {
  console.log('🛑  SIGTERM received. Closing server gracefully...')
  await mongoose.disconnect()
  process.exit(0)
})

export default reflectoApp
