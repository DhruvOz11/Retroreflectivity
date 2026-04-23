import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
dotenv.config({ path: join(__dirname, '.env') })

import RoadAsset from './server/models/RoadAsset.js'

const TOTAL_ASSETS = 500
const BATCH_SIZE = 100

// ─── IRC Thresholds (cd/lx/m²) ────────────────────────────
const THRESHOLDS = {
  SIGN_BOARD: { safeMin: 250, warningMin: 150, newMax: 700, degradedMin: 50 },
  PAVEMENT_MARKING: {
    safeMin: 100,
    warningMin: 50,
    newMax: 300,
    degradedMin: 20,
  },
  ROAD_STUD: { safeMin: 300, warningMin: 180, newMax: 800, degradedMin: 100 },
  DELINEATOR: { safeMin: 100, warningMin: 50, newMax: 500, degradedMin: 50 },
}

// Helper: random between min and max
const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min

// Get reflectivity based on desired health
const getReflectivityByHealth = (category, health) => {
  const t = THRESHOLDS[category]
  if (health === 'GREEN') return random(t.safeMin, t.newMax)
  if (health === 'YELLOW') return random(t.warningMin, t.safeMin - 1)
  return random(t.degradedMin, t.warningMin - 1)
}

// ─── Other helpers ────────────────────────────────────────
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)]
const highways = ['NH-48', 'NH-44', 'NH-19', 'NH-27', 'NH-16']
const categories = ['SIGN_BOARD', 'PAVEMENT_MARKING', 'ROAD_STUD', 'DELINEATOR']
const sides = ['LEFT', 'RIGHT', 'MEDIAN', 'OVERHEAD']
const corrosionZones = [
  'RURAL_HIGHWAY',
  'URBAN_HIGHWAY',
  'COASTAL_HIGHWAY',
  'INDUSTRIAL_ZONE',
  'MOUNTAIN_HIGHWAY',
]
const weatherStates = ['DRY_DAY', 'DRY_NIGHT', 'WET_DAY', 'WET_NIGHT', 'FOGGY']
const signTypes = [
  'MANDATORY',
  'CAUTIONARY',
  'INFORMATORY',
  'GANTRY',
  'SHOULDER_MOUNTED',
]
const sheetingTypes = ['TYPE_I', 'TYPE_III', 'TYPE_IV', 'TYPE_IX']

// Unique assetCode generator
const usedCodes = new Set()
const generateAssetCode = (highway, km, category, serial) => {
  const catCode =
    category === 'SIGN_BOARD'
      ? 'SB'
      : category === 'PAVEMENT_MARKING'
        ? 'PM'
        : category === 'ROAD_STUD'
          ? 'RS'
          : 'DL'
  return `${highway}-KM-${Math.floor(km)}-${catCode}-${String(serial).padStart(3, '0')}`
}

// Main generation
const generateAsset = (index, health) => {
  const highway = randomItem(highways)
  const kmMarker = random(0, 500)
  const category = randomItem(categories)
  let serial = index % 1000
  let assetCode = generateAssetCode(highway, kmMarker, category, serial)
  while (usedCodes.has(assetCode)) {
    serial = (serial + 1) % 1000
    assetCode = generateAssetCode(highway, kmMarker, category, serial)
  }
  usedCodes.add(assetCode)

  const currentReflectivity = getReflectivityByHealth(category, health)
  const lastInspection = new Date()
  lastInspection.setDate(lastInspection.getDate() - random(0, 180))
  const installationDate = new Date()
  installationDate.setDate(installationDate.getDate() - random(365, 3650))

  const lat = 23.2 + (Math.random() - 0.5) * 8
  const lng = 79.0 + (Math.random() - 0.5) * 12

  return {
    assetCode,
    highwayNumber: highway,
    kmMarker,
    side: randomItem(sides),
    ircCategory: category,
    signType: category === 'SIGN_BOARD' ? randomItem(signTypes) : 'N/A',
    retroreflectiveSheeting: randomItem(sheetingTypes),
    location: { type: 'Point', coordinates: [lng, lat] },
    corrosionZone: randomItem(corrosionZones),
    currentReflectivity,
    lastMeasurementWeatherState: randomItem(weatherStates),
    lastInspectionDate: lastInspection,
    installationDate,
    isActive: true,
    addedBy: new mongoose.Types.ObjectId('67a1b2c3d4e5f67890abcdef'),
  }
}

// ─── Seed with controlled distribution ─────────────────────
const seedBalanced = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_ATLAS_URI)
    console.log('✅ Connected')

    // Optional: Clear old data
    // await RoadAsset.deleteMany({});
    // console.log('Cleared existing assets');

    const assets = []
    // 20% RED, 30% YELLOW, 50% GREEN
    for (let i = 0; i < TOTAL_ASSETS; i++) {
      let health
      const rand = Math.random()
      if (rand < 0.2) health = 'RED'
      else if (rand < 0.5) health = 'YELLOW'
      else health = 'GREEN'
      assets.push(generateAsset(i, health))
    }

    let inserted = 0
    for (let i = 0; i < assets.length; i += BATCH_SIZE) {
      const batch = assets.slice(i, i + BATCH_SIZE)
      await RoadAsset.insertMany(batch, { ordered: false })
      inserted += batch.length
      console.log(`Inserted ${inserted}/${TOTAL_ASSETS}`)
    }

    // Count by health (approximate, based on reflectivity)
    const allAssets = await RoadAsset.find()
    let green = 0,
      yellow = 0,
      red = 0
    for (const a of allAssets) {
      const cat = a.ircCategory
      const thr = THRESHOLDS[cat]
      const ref = a.currentReflectivity
      if (ref >= thr.safeMin) green++
      else if (ref >= thr.warningMin) yellow++
      else red++
    }
    console.log(`\n📊 Asset health distribution:`)
    console.log(`   GREEN (safe): ${green}`)
    console.log(`   YELLOW (warning): ${yellow}`)
    console.log(`   RED (critical): ${red}`)

    process.exit(0)
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
}

seedBalanced()
