import express from 'express'
import jwt from 'jsonwebtoken'
import reflectoConfig from '../config/envConfig.js'

const router = express.Router()

// SIMPLE login – for development only (replace with real DB lookup later)
router.post('/login', (req, res) => {
  const { username, password } = req.body

  // Accept any credentials for demo, but you can add validation
  if (!username || !password) {
    return res
      .status(400)
      .json({ success: false, error: 'Username/password required' })
  }

  // Mock operator payload – adjust role/highway as needed
  const operatorPayload = {
    _id: '67a1b2c3d4e5f67890abcdef',
    role: 'ADMIN',
    assignedHighway: 'NH-48',
  }

  const token = jwt.sign(
    {
      userId: operatorPayload._id,
      role: operatorPayload.role,
      highway: operatorPayload.assignedHighway,
    },
    reflectoConfig.jwtSecret,
    { expiresIn: reflectoConfig.jwtExpiresIn || '7d' },
  )

  res.json({
    success: true,
    token,
    user: {
      role: operatorPayload.role,
      highway: operatorPayload.assignedHighway,
    },
  })
})

export default router
