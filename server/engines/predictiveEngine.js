/**
 * predictiveEngine.js
 * ─────────────────────────────────────────────────────────────────
 * ReflectoScan AI — Predictive Health Index (PHI) Engine
 *
 * Core formula:  R_future = R_current × e^(-(k_effective × t))
 *
 * where:
 *   R_current   = current reflectivity reading (cd/lx/m²)
 *   k_effective = base decay constant adjusted by environment
 *   t           = time in months
 *
 * The algorithm computes:
 *   1. k_effective  from weather state + environmental corrosion
 *   2. R_future(t)  the predicted reflectivity at future time t
 *   3. RUL          months before the asset falls below safety floor
 *   4. PHI score    0–100 health index for dashboard display
 * ─────────────────────────────────────────────────────────────────
 */
// Add at top (after imports)
import fetch from 'node-fetch';
import reflectoConfig from '../config/envConfig.js';

export const getCurrentWeather = async (lat, lng) => {
  if (!reflectoConfig.weatherApiKey) return 'DRY_DAY';
  try {
    const url = `${reflectoConfig.weatherBaseUrl}/weather?lat=${lat}&lon=${lng}&appid=${reflectoConfig.weatherApiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    const condition = data.weather[0].main;
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour > 18;
    if (condition.includes('Rain')) return isNight ? 'WET_NIGHT' : 'WET_DAY';
    if (condition.includes('Fog')) return 'FOGGY';
    return isNight ? 'DRY_NIGHT' : 'DRY_DAY';
  } catch (e) {
    return 'DRY_DAY';
  }
};

// ── Decay baseline constants (empirically derived from IRC field data) ──
const BASE_DECAY_RATES = {
  SIGN_BOARD: 0.012, // per month — sign boards degrade slowest
  PAVEMENT_MARKING: 0.025, // per month — high tyre erosion factor
  ROAD_STUD: 0.018, // per month — exposed to direct impact
  DELINEATOR: 0.015,
}

// ── Weather state multipliers (how much faster does k grow?) ───────────
const WEATHER_MULTIPLIERS = {
  DRY_DAY: 1.0, // baseline — standard measurement
  DRY_NIGHT: 1.05, // slight contrast shift; minimal extra decay
  WET_DAY: 1.3, // water film reduces effective retroreflectivity
  WET_NIGHT: 1.55, // worst combo: water + headlight scatter
  FOGGY: 1.45, // aerosol particle adhesion on sheeting surface
}

// ── Environmental corrosion constants (location-specific) ─────────────
const CORROSION_PROFILES = {
  INDUSTRIAL_ZONE: 0.008, // high exhaust + chemical pollution
  COASTAL_HIGHWAY: 0.006, // salt spray corrosion
  MOUNTAIN_HIGHWAY: 0.004, // UV + freeze-thaw cycling
  URBAN_HIGHWAY: 0.005, // mixed pollution
  RURAL_HIGHWAY: 0.002, // low corrosion baseline
}

// ── Safety floor thresholds per IRC standard ──────────────────────────
const SAFETY_FLOORS = {
  SIGN_BOARD: 150, // cd/lx/m²
  PAVEMENT_MARKING: 50,
  ROAD_STUD: 180,
  DELINEATOR: 100,
}

/**
 * computeDecayConstant
 * Blends the base rate with weather multiplier and corrosion constant
 * to produce the effective k used in the exponential model.
 *
 * @param {string} assetCategory   - SIGN_BOARD | PAVEMENT_MARKING | ROAD_STUD | DELINEATOR
 * @param {string} weatherState    - DRY_DAY | DRY_NIGHT | WET_DAY | WET_NIGHT | FOGGY
 * @param {string} corrosionZone   - key from CORROSION_PROFILES
 * @returns {number} effectiveK    - adjusted decay constant per month
 */
const computeDecayConstant = (assetCategory, weatherState, corrosionZone) => {
  const baseDecay =
    BASE_DECAY_RATES[assetCategory] ?? BASE_DECAY_RATES.SIGN_BOARD
  const weatherBoost = WEATHER_MULTIPLIERS[weatherState] ?? 1.0
  const corrosionAdd =
    CORROSION_PROFILES[corrosionZone] ?? CORROSION_PROFILES.RURAL_HIGHWAY

  // Effective k = (base × weatherMultiplier) + corrosion offset
  const effectiveK = baseDecay * weatherBoost + corrosionAdd
  return effectiveK
}

/**
 * projectFutureReflectivity
 * Main formula: R_future = R_current × e^(-(k_effective × t))
 *
 * @param {number} currentReflectivity  - measured reading (cd/lx/m²)
 * @param {number} effectiveK           - from computeDecayConstant()
 * @param {number} monthsAhead          - forecast horizon
 * @returns {number} projected reflectivity at t = monthsAhead
 */
const projectFutureReflectivity = (
  currentReflectivity,
  effectiveK,
  monthsAhead,
) => {
  return currentReflectivity * Math.exp(-(effectiveK * monthsAhead))
}

/**
 * estimateRemainingUsefulLife
 * Solves R_future = safetyFloor for t:
 *   t = -ln(safetyFloor / R_current) / k_effective
 *
 * @param {number} currentReflectivity
 * @param {number} effectiveK
 * @param {number} safetyFloor
 * @returns {number} RUL in months (capped at 120 = 10 years)
 */
const estimateRemainingUsefulLife = (
  currentReflectivity,
  effectiveK,
  safetyFloor,
) => {
  if (currentReflectivity <= safetyFloor) return 0 // already past threshold

  const timeToFloor = -Math.log(safetyFloor / currentReflectivity) / effectiveK
  return Math.min(Math.round(timeToFloor * 10) / 10, 120) // 1 decimal, max 10 years
}

/**
 * computePHI
 * Maps current reflectivity to a 0–100 "Predictive Health Index"
 * 100 = brand new; 0 = completely degraded.
 *
 * Uses a piecewise linear scale anchored at safetyFloor (→ 0)
 * and typical new-install value (→ 100).
 *
 * @param {number} currentReflectivity
 * @param {string} assetCategory
 * @returns {number} PHI score 0–100
 */
const computePHI = (currentReflectivity, assetCategory) => {
  const INSTALL_BASELINES = {
    SIGN_BOARD: 700,
    PAVEMENT_MARKING: 300,
    ROAD_STUD: 800,
    DELINEATOR: 500,
  }

  const floorValue = SAFETY_FLOORS[assetCategory] ?? 150
  const baselineValue = INSTALL_BASELINES[assetCategory] ?? 700

  // Clamp and normalise to 0–100
  const clamped = Math.max(
    floorValue,
    Math.min(currentReflectivity, baselineValue),
  )
  const phi = ((clamped - floorValue) / (baselineValue - floorValue)) * 100

  return Math.round(phi * 10) / 10
}

/**
 * getHealthStatus
 * Returns a human-readable status label and color code.
 */
const getHealthStatus = (phi) => {
  if (phi >= 60) return { label: 'SAFE', color: '#22c55e', code: 'GREEN' }
  if (phi >= 30) return { label: 'WARNING', color: '#f59e0b', code: 'YELLOW' }
  return { label: 'IMMEDIATE_REPLACEMENT', color: '#ef4444', code: 'RED' }
}

// ── Build a monthly decay forecast table (12 months ahead) ────────────
const buildForecastTimeline = (
  currentReflectivity,
  effectiveK,
  assetCategory,
) => {
  return Array.from({ length: 13 }, (_, monthIndex) => {
    const projectedValue = projectFutureReflectivity(
      currentReflectivity,
      effectiveK,
      monthIndex,
    )
    const phi = computePHI(projectedValue, assetCategory)
    return {
      month: monthIndex,
      projectedReflectivity: Math.round(projectedValue * 10) / 10,
      phi,
      status: getHealthStatus(phi).code,
    }
  })
}

/**
 * ═══════════════════════════════════════════════════════════════
 * runPredictiveAnalysis — Master entry point
 * Called by the Express route /api/v1/predict-maintenance
 * ═══════════════════════════════════════════════════════════════
 *
 * @param {Object} assetPayload
 * @param {string} assetPayload.assetId
 * @param {string} assetPayload.assetCategory       - SIGN_BOARD | PAVEMENT_MARKING | ROAD_STUD | DELINEATOR
 * @param {number} assetPayload.currentReflectivity - measured cd/lx/m²
 * @param {string} assetPayload.weatherState        - current measurement condition
 * @param {string} assetPayload.corrosionZone       - environment zone
 * @param {Date}   assetPayload.lastInspectionDate
 *
 * @returns {Object} Full PHI analysis result
 */
export const runPredictiveAnalysis = (assetPayload) => {
  const {
    assetId,
    assetCategory = 'SIGN_BOARD',
    currentReflectivity,
    weatherState = 'DRY_DAY',
    corrosionZone = 'RURAL_HIGHWAY',
    lastInspectionDate,
  } = assetPayload

  // ── Validate inputs ────────────────────────────────────────────
  if (typeof currentReflectivity !== 'number' || currentReflectivity < 0) {
    throw new Error(
      `[predictiveEngine] Invalid reflectivity value: ${currentReflectivity}`,
    )
  }
  if (!BASE_DECAY_RATES[assetCategory]) {
    throw new Error(
      `[predictiveEngine] Unknown assetCategory: ${assetCategory}`,
    )
  }

  // ── Core calculations ──────────────────────────────────────────
  const effectiveK = computeDecayConstant(
    assetCategory,
    weatherState,
    corrosionZone,
  )
  const safetyFloor = SAFETY_FLOORS[assetCategory]
  const rulMonths = estimateRemainingUsefulLife(
    currentReflectivity,
    effectiveK,
    safetyFloor,
  )
  const phiScore = computePHI(currentReflectivity, assetCategory)
  const healthStatus = getHealthStatus(phiScore)
  const forecastTimeline = buildForecastTimeline(
    currentReflectivity,
    effectiveK,
    assetCategory,
  )
  const needsFlag = currentReflectivity < safetyFloor

  // ── Project what reflectivity looks like under simulated weather ──
  const simulatedConditions = Object.entries(WEATHER_MULTIPLIERS).map(
    ([condition, multiplier]) => {
      const simK =
        BASE_DECAY_RATES[assetCategory] * multiplier +
        (CORROSION_PROFILES[corrosionZone] ?? 0.002)
      const simRUL = estimateRemainingUsefulLife(
        currentReflectivity,
        simK,
        safetyFloor,
      )
      const sim3MonthVal = projectFutureReflectivity(
        currentReflectivity,
        simK,
        3,
      )
      return {
        condition,
        multiplier,
        simulatedRUL: simRUL,
        threeMonthProjection: Math.round(sim3MonthVal * 10) / 10,
      }
    },
  )

  // ── Maintenance recommendation ────────────────────────────────
  let maintenanceAction
  if (rulMonths <= 0) maintenanceAction = 'REPLACE_IMMEDIATELY'
  else if (rulMonths <= 3) maintenanceAction = 'SCHEDULE_URGENT_REPLACEMENT'
  else if (rulMonths <= 6) maintenanceAction = 'PLAN_MAINTENANCE_SOON'
  else if (rulMonths <= 12) maintenanceAction = 'MONITOR_CLOSELY'
  else maintenanceAction = 'ROUTINE_INSPECTION'

  return {
    assetId,
    assetCategory,
    analysisTimestamp: new Date().toISOString(),
    lastInspectionDate,
    currentReflectivity,
    safetyFloor,
    effectiveK: Math.round(effectiveK * 10000) / 10000,
    weatherState,
    corrosionZone,

    // Health indicators
    phiScore,
    healthStatus,
    rulMonths,
    needsImmediateFlag: needsFlag,
    maintenanceAction,

    // Forecast
    forecastTimeline,
    simulatedConditions,
  }
}

// ── Named exports for unit testing individual sub-functions ───────────
export {
  computeDecayConstant,
  projectFutureReflectivity,
  estimateRemainingUsefulLife,
  computePHI,
  getHealthStatus,
  WEATHER_MULTIPLIERS,
  CORROSION_PROFILES,
  SAFETY_FLOORS,
  BASE_DECAY_RATES,
}
