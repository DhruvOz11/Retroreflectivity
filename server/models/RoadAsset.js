/**
 * RoadAsset.js — MongoDB Schema (Mongoose)
 * ReflectoScan AI — Asset Registry
 *
 * Stores every retroreflective highway asset:
 * sign boards, pavement markings, road studs, delineators
 */

import mongoose from 'mongoose'

// ── Sub-schema: GPS location (GeoJSON Point for spatial queries) ──────
const highwayGeoPoint = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: (coords) =>
          coords.length === 2 &&
          coords[0] >= -180 &&
          coords[0] <= 180 &&
          coords[1] >= -90 &&
          coords[1] <= 90,
        message: 'Invalid GeoJSON coordinates.',
      },
    },
  },
  { _id: false },
)

// ── Sub-schema: Single inspection record ─────────────────────────────
const inspectionLogEntry = new mongoose.Schema(
  {
    inspectedAt: { type: Date, default: Date.now },
    reflectivityReading: { type: Number, required: true }, // cd/lx/m²
    weatherState: {
      type: String,
      enum: ['DRY_DAY', 'DRY_NIGHT', 'WET_DAY', 'WET_NIGHT', 'FOGGY'],
      default: 'DRY_DAY',
    },
    deviceType: {
      type: String,
      enum: [
        'HANDHELD_IRC67',
        'VEHICLE_MOUNTED',
        'DRONE_AI',
        'PIXEL_INTENSITY_AI',
      ],
      default: 'VEHICLE_MOUNTED',
    },
    operatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    imageUrl: { type: String }, // Cloudinary URL
    phiScoreAtTime: { type: Number, min: 0, max: 100 },
    notes: { type: String, maxlength: 500 },
  },
  { _id: true },
)

// ── Sub-schema: Predictive Health result snapshot ─────────────────────
const predictiveSnapshot = new mongoose.Schema(
  {
    computedAt: { type: Date, default: Date.now },
    phiScore: { type: Number, min: 0, max: 100 },
    rulMonths: { type: Number, min: 0 },
    maintenanceAction: { type: String },
    effectiveK: { type: Number },
    healthStatusCode: { type: String, enum: ['GREEN', 'YELLOW', 'RED'] },
    flaggedForReview: { type: Boolean, default: false },
  },
  { _id: false },
)

// ── MAIN SCHEMA ────────────────────────────────────────────────────────
const roadAssetSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────────────
    assetCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      // Format: NH-48-KM-234-SB-001  (highway-km-category-serial)
      match: /^[A-Z0-9\-]+$/,
    },

    highwayNumber: { type: String, required: true, trim: true }, // e.g. "NH-48"
    kmMarker: { type: Number, required: true }, // km post value
    side: {
      type: String,
      enum: ['LEFT', 'RIGHT', 'MEDIAN', 'OVERHEAD'],
      default: 'LEFT',
    },

    // ── Asset Classification (IRC 67 / IRC 35) ────────────────────
    ircCategory: {
      type: String,
      enum: ['SIGN_BOARD', 'PAVEMENT_MARKING', 'ROAD_STUD', 'DELINEATOR'],
      required: true,
    },
    signType: {
      type: String,
      enum: [
        'MANDATORY',
        'CAUTIONARY',
        'INFORMATORY',
        'GANTRY',
        'SHOULDER_MOUNTED',
        'N/A',
      ],
      default: 'N/A',
    },
    retroreflectiveSheeting: {
      type: String,
      enum: ['TYPE_I', 'TYPE_III', 'TYPE_IV', 'TYPE_IX', 'UNKNOWN'],
      default: 'UNKNOWN',
    },

    // ── Location ──────────────────────────────────────────────────
    location: {
      type: highwayGeoPoint,
      required: true,
      index: '2dsphere', // enables fast geospatial queries
    },
    corrosionZone: {
      type: String,
      enum: [
        'INDUSTRIAL_ZONE',
        'COASTAL_HIGHWAY',
        'MOUNTAIN_HIGHWAY',
        'URBAN_HIGHWAY',
        'RURAL_HIGHWAY',
      ],
      default: 'RURAL_HIGHWAY',
    },

    // ── Current Reflectivity Reading ──────────────────────────────
    currentReflectivity: {
      type: Number,
      required: true,
      min: 0,
    },
    lastMeasurementWeatherState: {
      type: String,
      enum: ['DRY_DAY', 'DRY_NIGHT', 'WET_DAY', 'WET_NIGHT', 'FOGGY'],
      default: 'DRY_DAY',
    },
    lastInspectionDate: { type: Date, required: true },
    installationDate: { type: Date },

    // ── Predictive Health ─────────────────────────────────────────
    latestPHI: predictiveSnapshot,

    // ── Inspection History (last 24 records kept inline) ─────────
    inspectionHistory: {
      type: [inspectionLogEntry],
      validate: {
        validator: (arr) => arr.length <= 24,
        message:
          'Inspection history is capped at 24 records. Archive older entries.',
      },
    },

    // ── Admin flags ───────────────────────────────────────────────
    isFlaggedForReplacement: { type: Boolean, default: false },
    maintenanceScheduledAt: { type: Date },
    isActive: { type: Boolean, default: true },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true, // adds createdAt, updatedAt
    collection: 'road_assets',
  },
)

// ── Indexes for common query patterns ────────────────────────────────
roadAssetSchema.index({ highwayNumber: 1, kmMarker: 1 })
roadAssetSchema.index({ ircCategory: 1, 'latestPHI.healthStatusCode': 1 })
roadAssetSchema.index({ isFlaggedForReplacement: 1 })
roadAssetSchema.index({ 'latestPHI.rulMonths': 1 })

// ── Virtual: human-readable health label ──────────────────────────────
roadAssetSchema.virtual('healthLabel').get(function () {
  const phi = this.latestPHI?.phiScore
  if (phi == null) return 'NOT_ANALYZED'
  if (phi >= 60) return 'SAFE'
  if (phi >= 30) return 'WARNING'
  return 'CRITICAL'
})

// ── Pre-save: auto-flag if PHI is in red zone ─────────────────────────
roadAssetSchema.pre('save', function (nextHook) {
  const phi = this.latestPHI?.phiScore
  if (phi != null && phi < 30) {
    this.isFlaggedForReplacement = true
  }
  nextHook()
})

const RoadAsset = mongoose.model('RoadAsset', roadAssetSchema)

export default RoadAsset
