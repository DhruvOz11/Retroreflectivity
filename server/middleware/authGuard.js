/**
 * authGuard.js — JWT Authentication Middleware
 * ReflectoScan AI
 *
 * Protects routes from unauthenticated access.
 * Extracts and verifies the Bearer token from Authorization header.
 * Attaches decoded `operatorPayload` to req for downstream use.
 */

import jwt from 'jsonwebtoken'
import reflectoConfig from '../config/envConfig.js'

// ── Rate limit tracker (in-memory; use Redis in production) ───────────
const failedAttemptTracker = new Map()
const MAX_FAILED_WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const MAX_FAILED_ATTEMPTS = 10

const logFailedAttempt = (ipAddress) => {
  const existingRecord = failedAttemptTracker.get(ipAddress) || {
    count: 0,
    windowStart: Date.now(),
  }

  // Reset window if expired
  if (Date.now() - existingRecord.windowStart > MAX_FAILED_WINDOW_MS) {
    failedAttemptTracker.set(ipAddress, { count: 1, windowStart: Date.now() })
    return 1
  }

  existingRecord.count += 1
  failedAttemptTracker.set(ipAddress, existingRecord)
  return existingRecord.count
}

const clearFailedAttempts = (ipAddress) => {
  failedAttemptTracker.delete(ipAddress)
}

// ── Main guard middleware ─────────────────────────────────────────────
export const authGuard = (req, res, next) => {
  const requestorIP = req.ip || req.connection.remoteAddress
  const authHeaderValue = req.headers.authorization

  // ── 1. Check if header exists ─────────────────────────────────────
  if (!authHeaderValue || !authHeaderValue.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Provide a valid Bearer token.',
    })
  }

  // ── 2. Brute-force check ──────────────────────────────────────────
  const failCount = failedAttemptTracker.get(requestorIP)
  if (
    failCount &&
    failCount.count >= MAX_FAILED_ATTEMPTS &&
    Date.now() - failCount.windowStart < MAX_FAILED_WINDOW_MS
  ) {
    return res.status(429).json({
      success: false,
      error: 'Too many failed auth attempts. Try again in 15 minutes.',
    })
  }

  // ── 3. Extract and verify token ───────────────────────────────────
  const tokenString = authHeaderValue.split(' ')[1]

  try {
    const decodedOperator = jwt.verify(tokenString, reflectoConfig.jwtSecret)

    // Clear any previous failed attempts on success
    clearFailedAttempts(requestorIP)

    // Attach to request for downstream handlers
    req.operatorPayload = {
      userId: decodedOperator.userId,
      role: decodedOperator.role, // 'ADMIN' | 'INSPECTOR' | 'VIEWER'
      highway: decodedOperator.highway, // optional: restrict operator to specific highway
    }

    return next()
  } catch (jwtError) {
    logFailedAttempt(requestorIP)

    if (jwtError.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Session expired. Please log in again.',
        code: 'TOKEN_EXPIRED',
      })
    }

    return res.status(401).json({
      success: false,
      error: 'Invalid token. Authentication failed.',
      code: 'TOKEN_INVALID',
    })
  }
}

// ── Role-based access guard (use after authGuard) ─────────────────────
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    const { role } = req.operatorPayload || {}

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${role}`,
      })
    }
    return next()
  }
}

// ── Token generator utility (used in /auth/login route) ───────────────
export const generateAuthToken = (operatorData) => {
  return jwt.sign(
    {
      userId: operatorData._id.toString(),
      role: operatorData.role,
      highway: operatorData.assignedHighway || null,
    },
    reflectoConfig.jwtSecret,
    { expiresIn: reflectoConfig.jwtExpiresIn },
  )
}
