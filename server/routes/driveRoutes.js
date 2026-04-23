import express from 'express'
import { authGuard } from '../middleware/authGuard.js'
import RoadAsset from '../models/RoadAsset.js'

const router = express.Router()
router.use(authGuard) // all drive endpoints require login

// POST /api/v1/drive/flag – report a low-reflectivity area
router.post('/flag', async (req, res) => {
  try {
    const { lat, lng, brightness, imageUrl, weather, corrosionZone } = req.body
    const { userId, role, highway } = req.operatorPayload

    // Create a temporary asset record (or just log)
    const tempAsset = new RoadAsset({
      assetCode: `FLAG-${Date.now()}`,
      highwayNumber: highway || 'UNKNOWN',
      kmMarker: 0,
      ircCategory: 'SIGN_BOARD',
      location: { type: 'Point', coordinates: [lng, lat] },
      currentReflectivity: brightness, // 0-255 mapped to cd/lx/m² in demo
      lastInspectionDate: new Date(),
      corrosionZone: corrosionZone || 'RURAL_HIGHWAY',
      lastMeasurementWeatherState: weather || 'DRY_DAY',
      addedBy: userId,
      isFlaggedForReplacement: brightness < 100,
      latestPHI: {
        phiScore: brightness / 2.55,
        healthStatusCode: brightness < 100 ? 'RED' : 'YELLOW',
      },
    })
    await tempAsset.save()

    res.json({ success: true, assetId: tempAsset._id })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
