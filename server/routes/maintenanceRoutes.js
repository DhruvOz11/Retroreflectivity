/**
 * maintenanceRoutes.js — Express Router
 * ReflectoScan AI
 *
 * Base path: /api/v1
 * All routes are protected by authGuard (JWT).
 */

import express from 'express'
import mongoose from 'mongoose'
import RoadAsset from '../models/RoadAsset.js'
import { runPredictiveAnalysis } from '../engines/predictiveEngine.js'
import { authGuard, requireRole } from '../middleware/authGuard.js'
import reflectoConfig from '../config/envConfig.js'

const highwayRouter = express.Router()

// ── All routes below require valid JWT ────────────────────────────────
highwayRouter.use(authGuard)

// ═══════════════════════════════════════════════════════════════════════
// POST /api/v1/predict-maintenance
// Run the PHI engine on one or more assets.
// Body: { assetIds: [...] }  OR  { assetId: "single-id" }
// ═══════════════════════════════════════════════════════════════════════
highwayRouter.post('/predict-maintenance', async (req, res) => {
  try {
    const { assetId, assetIds, weatherState, corrosionZone } = req.body

    // Accept either a single ID or a batch
    const targetIdList = assetIds ? assetIds : assetId ? [assetId] : null

    if (!targetIdList || targetIdList.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Provide assetId (single) or assetIds (batch array).',
      })
    }

    if (targetIdList.length > 500) {
      return res.status(400).json({
        success: false,
        error: 'Batch limit is 500 assets per request.',
      })
    }

    // ── Fetch assets from DB ──────────────────────────────────────
    // Convert each ID to either ObjectId (if valid) or fallback to assetCode search
    const queryConditions = targetIdList.map((id) => {
      // Check if id is a valid 24-character hex string
      const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(id)
      if (isValidObjectId) {
        return { _id: new mongoose.Types.ObjectId(id) }
      } else {
        return { assetCode: id.toUpperCase() }
      }
    })
    const highwayNodes = await RoadAsset.find({
      $or: queryConditions,
      isActive: true,
    }).lean()

    if (highwayNodes.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No active assets found for given IDs.',
      })
    }

    // ── Run the predictive engine on each asset ───────────────────
    const analysisResults = []
    const flaggedAssetIds = []
    const safetyAlerts = []

    for (const singleNode of highwayNodes) {
      const enginePayload = {
        assetId: singleNode._id.toString(),
        assetCategory: singleNode.ircCategory,
        currentReflectivity: singleNode.currentReflectivity,
        weatherState:
          weatherState || singleNode.lastMeasurementWeatherState || 'DRY_DAY',
        corrosionZone:
          corrosionZone || singleNode.corrosionZone || 'RURAL_HIGHWAY',
        lastInspectionDate: singleNode.lastInspectionDate,
      }

      const phiResult = runPredictiveAnalysis(enginePayload)
      analysisResults.push(phiResult)

      // ── Persist updated PHI snapshot back to DB ───────────────
      const phiSnapshot = {
        computedAt: new Date(),
        phiScore: phiResult.phiScore,
        rulMonths: phiResult.rulMonths,
        maintenanceAction: phiResult.maintenanceAction,
        effectiveK: phiResult.effectiveK,
        healthStatusCode: phiResult.healthStatus.code,
        flaggedForReview: phiResult.needsImmediateFlag,
      }

      await RoadAsset.findByIdAndUpdate(singleNode._id, {
        latestPHI: phiSnapshot,
        isFlaggedForReplacement: phiResult.needsImmediateFlag,
      })

      // ── Collect assets that breach the safety threshold ───────
      if (
        phiResult.currentReflectivity <
        reflectoConfig.safetyThresholds.signBoard.warningMin
      ) {
        flaggedAssetIds.push(singleNode._id.toString())
        safetyAlerts.push({
          assetId: singleNode._id.toString(),
          assetCode: singleNode.assetCode,
          highwayNumber: singleNode.highwayNumber,
          kmMarker: singleNode.kmMarker,
          reflectivity: phiResult.currentReflectivity,
          safetyFloor: phiResult.safetyFloor,
          rulMonths: phiResult.rulMonths,
          action: phiResult.maintenanceAction,
          coordinates: singleNode.location.coordinates,
        })
      }
    }

    return res.status(200).json({
      success: true,
      analysedCount: analysisResults.length,
      flaggedCount: flaggedAssetIds.length,
      safetyAlerts,
      results: analysisResults,
    })
  } catch (routeError) {
    console.error('[POST /predict-maintenance] Error:', routeError.message)
    return res.status(500).json({
      success: false,
      error: 'Internal server error during predictive analysis.',
      detail:
        process.env.NODE_ENV === 'development' ? routeError.message : undefined,
    })
  }
})

// ═══════════════════════════════════════════════════════════════════════
// GET /api/v1/assets
// List all assets with optional filter/sort params
// Query: ?highway=NH-48&status=RED&page=1&limit=50
// ═══════════════════════════════════════════════════════════════════════
highwayRouter.get('/assets', async (req, res) => {
  try {
    const {
      highway,
      status,
      category,
      page = 1,
      limit = 50,
      sortField = 'latestPHI.phiScore',
      sortOrder = 'asc',
    } = req.query

    const filterQuery = { isActive: true }
    if (highway) filterQuery.highwayNumber = highway.toUpperCase()
    if (category) filterQuery.ircCategory = category.toUpperCase()
    if (status) filterQuery['latestPHI.healthStatusCode'] = status.toUpperCase()

    const assetPage = await RoadAsset.find(filterQuery)
      .sort({ [sortField]: sortOrder === 'asc' ? 1 : -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean()

    const totalCount = await RoadAsset.countDocuments(filterQuery)

    return res.status(200).json({
      success: true,
      totalCount,
      page: Number(page),
      limit: Number(limit),
      assets: assetPage,
    })
  } catch (listError) {
    console.error('[GET /assets] Error:', listError.message)
    return res
      .status(500)
      .json({ success: false, error: 'Failed to fetch assets.' })
  }
})

// ═══════════════════════════════════════════════════════════════════════
// GET /api/v1/assets/:assetId
// Single asset detail with full inspection history
// ═══════════════════════════════════════════════════════════════════════
highwayRouter.get('/assets/:assetId', async (req, res) => {
  try {
    const singleAssetNode = await RoadAsset.findById(req.params.assetId)
    if (!singleAssetNode) {
      return res.status(404).json({ success: false, error: 'Asset not found.' })
    }
    return res.status(200).json({ success: true, asset: singleAssetNode })
  } catch (fetchError) {
    return res
      .status(500)
      .json({ success: false, error: 'Failed to fetch asset.' })
  }
})

// ═══════════════════════════════════════════════════════════════════════
// POST /api/v1/assets  (Admin/Inspector only)
// Register a new road asset
// ═══════════════════════════════════════════════════════════════════════
highwayRouter.post(
  '/assets',
  requireRole('ADMIN', 'INSPECTOR'),
  async (req, res) => {
    try {
      const freshAssetNode = new RoadAsset({
        ...req.body,
        addedBy: req.operatorPayload.userId,
      })

      const savedNode = await freshAssetNode.save()

      // Automatically run the first PHI analysis
      const initialAnalysis = runPredictiveAnalysis({
        assetId: savedNode._id.toString(),
        assetCategory: savedNode.ircCategory,
        currentReflectivity: savedNode.currentReflectivity,
        weatherState: savedNode.lastMeasurementWeatherState,
        corrosionZone: savedNode.corrosionZone,
        lastInspectionDate: savedNode.lastInspectionDate,
      })

      await RoadAsset.findByIdAndUpdate(savedNode._id, {
        latestPHI: {
          computedAt: new Date(),
          phiScore: initialAnalysis.phiScore,
          rulMonths: initialAnalysis.rulMonths,
          maintenanceAction: initialAnalysis.maintenanceAction,
          effectiveK: initialAnalysis.effectiveK,
          healthStatusCode: initialAnalysis.healthStatus.code,
        },
      })

      return res.status(201).json({
        success: true,
        asset: savedNode,
        initialAnalysis: initialAnalysis,
      })
    } catch (createError) {
      if (createError.name === 'ValidationError') {
        return res
          .status(400)
          .json({ success: false, error: createError.message })
      }
      if (createError.code === 11000) {
        return res
          .status(409)
          .json({ success: false, error: 'Asset code already exists.' })
      }
      return res
        .status(500)
        .json({ success: false, error: 'Failed to create asset.' })
    }
  },
)

// ═══════════════════════════════════════════════════════════════════════
// GET /api/v1/dashboard-summary
// Aggregate stats for the main dashboard
// ═══════════════════════════════════════════════════════════════════════
highwayRouter.get('/dashboard-summary', async (req, res) => {
  try {
    const summaryPipeline = await RoadAsset.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$latestPHI.healthStatusCode',
          assetCount: { $sum: 1 },
          avgPHI: { $avg: '$latestPHI.phiScore' },
          avgRUL: { $avg: '$latestPHI.rulMonths' },
        },
      },
    ])

    const totalAssets = await RoadAsset.countDocuments({ isActive: true })
    const flaggedForReplace = await RoadAsset.countDocuments({
      isFlaggedForReplacement: true,
    })

    const categoryBreakdown = await RoadAsset.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$ircCategory',
          count: { $sum: 1 },
          avgReflectivity: { $avg: '$currentReflectivity' },
        },
      },
    ])

    return res.status(200).json({
      success: true,
      summary: {
        totalAssets,
        flaggedForReplace,
        healthBreakdown: summaryPipeline,
        categoryBreakdown,
      },
    })
  } catch (aggError) {
    return res
      .status(500)
      .json({ success: false, error: 'Dashboard summary failed.' })
  }
})

export default highwayRouter
