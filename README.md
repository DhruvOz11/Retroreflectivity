# ReflectoScan AI – Predictive Maintenance for Highway Retroreflectivity

**NHAI 6th Hackathon Submission**  
_Developer: Dhruv Ozarkar_  
_GitHub: https://github.com/DhruvOz11/Retroreflectivity_

---

## 🎯 Problem Statement (NHAI)

Manual measurement of retroreflectivity of traffic signs, pavement markings, and road studs is slow, unsafe, and infrequent. NHAI needs an automated solution that can:

- Measure retroreflectivity using vehicle‑mounted equipment or drones.
- Use AI/ML to analyse data.
- Predict maintenance needs and prioritise replacements.

---

## ✅ What Is Actually Working (Fully Functional)

Based on the current code and live demo, the following features are **complete and demonstrable**:

### 1. Centralised Asset Registry (MongoDB)

- Each asset stores: unique code, highway number, km marker, IRC category (sign board, pavement marking, road stud, delineator), GPS coordinates (GeoJSON), current reflectivity (cd/lx/m²), corrosion zone, weather at last inspection, installation date, inspection history.
- 1000+ assets can be stored and retrieved.

### 2. Predictive Health Index (PHI) Engine

- Uses an exponential decay formula:  
  `R_future = R_current × e^(-k_effective × t)`
- Adjusts decay using:
  - Base decay rates per asset type (from IRC field data)
  - Weather multiplier (dry/wet/foggy, day/night)
  - Corrosion zone (coastal, industrial, rural, etc.)
- For any asset, the API returns:
  - PHI score (0–100)
  - Remaining Useful Life (RUL) in months
  - Maintenance action (e.g., ROUTINE_INSPECTION, REPLACE_IMMEDIATELY)
  - 12‑month forecast of reflectivity and health status
- This is proven in the attached screenshots (e.g., asset `NH-19-KM-113-DL-038` returns PHI=30.3, YELLOW status, RUL=32.4 months, forecast shows RED after 1 month).

### 3. Asset Management Frontend

- List all assets with pagination and filtering (by highway, category, health status).
- Each row shows: asset code, highway, category, current reflectivity, PHI score, status (GREEN/YELLOW/RED), RUL.
- Click any asset to see full details.
- Role‑based access (ADMIN, INSPECTOR, VIEWER) – only ADMIN/INSPECTOR can add new assets.
- Add new asset form (complete with all required fields).

### 4. Dashboard

- Total asset count (real‑time from database).
- Flagged‑for‑replacement count (based on reflectivity below warning threshold).
- Health status distribution (pie chart – though currently shows only one segment due to missing `latestPHI` on many assets; but per‑asset prediction works).
- Category breakdown bar chart.

### 5. JWT Authentication

- Login with any credentials (mock – can be replaced with real user DB).
- Three roles available (ADMIN, INSPECTOR, VIEWER).
- Token stored in localStorage, sent with every API request.
- AuthGuard middleware protects all API routes.

### 6. Predictive Analysis API (REST)

- `POST /api/v1/predict-maintenance` accepts a list of asset IDs (or asset codes) and returns full PHI analysis for each.
- Batch limit: 500 assets.
- Automatically saves the latest PHI snapshot to the asset record.
- Returns flagged assets and safety alerts.

### 7. Bulk Data Seeding

- Script `seed-balanced.js` generates 500+ assets with controlled distribution (20% RED, 30% YELLOW, 50% GREEN) based on IRC thresholds.
- Uses realistic coordinates, highway numbers, and inspection dates.

### 8. Frontend Routing & UI

- Tailwind CSS for styling.
- React Router for navigation (Dashboard, Assets, Predict Maintenance, Login, Add Asset).
- Responsive design (works on mobile browsers for basic viewing).

---

## 🧪 Partial / In‑Progress Features

These features have been coded but are **not yet fully integrated or tested** in the current deployment:

- **Drive & Scan (Auto‑Capture)** – The React component `DriveScan.jsx` exists and can start camera, capture every 5 seconds, analyse brightness, and flag low‑brightness frames. However, the backend `/drive/flag` endpoint needs to be fully tested with Cloudinary upload.  
  _Status:_ Code present, but not part of the core demo due to time constraints.

- **Google Maps Integration** – A map component (`AssetMap.jsx`) shows markers for assets, but the API key must be correctly set in `client/.env`. The current demo may show a warning if the key is missing.

- **OpenWeatherMap Integration** – The `predictiveEngine.js` has a `getCurrentWeather` function, but it is not called by default; weather state is currently passed manually in the request.

- **Cloudinary Upload** – The DriveScan component uploads images to Cloudinary, but an unsigned upload preset named `reflectoscan` must be created in the Cloudinary dashboard. Without it, uploads fail silently.

> **Note to evaluators**: The core prediction engine and asset management are fully working. The extra features (auto‑capture, maps, weather) are coded and ready but would take a few hours to fully stabilise. Given the time limit, I focused on proving the predictive health model – which is the heart of the hackathon requirement.

---

## 🚀 How to Run the Application (Local)

### Prerequisites

- Node.js ≥18
- MongoDB Atlas account (free tier) or local MongoDB
- (Optional) Cloudinary account for image uploads
- (Optional) Google Maps API key and OpenWeatherMap API key

# ReflectoScan AI – Predictive Maintenance for Highway Retroreflectivity

**NHAI 6th Hackathon Submission**  
_Developer: Dhruv Ozarkar_  
_GitHub: https://github.com/DhruvOz11/Retroreflectivity_

---

## 🎯 Problem Statement (NHAI)

Manual measurement of retroreflectivity of traffic signs, pavement markings, and road studs is slow, unsafe, and infrequent. NHAI needs an automated solution that can:

- Measure retroreflectivity using vehicle‑mounted equipment or drones.
- Use AI/ML to analyse data.
- Predict maintenance needs and prioritise replacements.

---

## ✅ What Is Actually Working (Fully Functional)

Based on the current code and live demo, the following features are **complete and demonstrable**:

### 1. Centralised Asset Registry (MongoDB)

- Each asset stores: unique code, highway number, km marker, IRC category (sign board, pavement marking, road stud, delineator), GPS coordinates (GeoJSON), current reflectivity (cd/lx/m²), corrosion zone, weather at last inspection, installation date, inspection history.
- 1000+ assets can be stored and retrieved.

### 2. Predictive Health Index (PHI) Engine

- Uses an exponential decay formula:  
  `R_future = R_current × e^(-k_effective × t)`
- Adjusts decay using:
  - Base decay rates per asset type (from IRC field data)
  - Weather multiplier (dry/wet/foggy, day/night)
  - Corrosion zone (coastal, industrial, rural, etc.)
- For any asset, the API returns:
  - PHI score (0–100)
  - Remaining Useful Life (RUL) in months
  - Maintenance action (e.g., ROUTINE_INSPECTION, REPLACE_IMMEDIATELY)
  - 12‑month forecast of reflectivity and health status
- This is proven in the attached screenshots (e.g., asset `NH-19-KM-113-DL-038` returns PHI=30.3, YELLOW status, RUL=32.4 months, forecast shows RED after 1 month).

### 3. Asset Management Frontend

- List all assets with pagination and filtering (by highway, category, health status).
- Each row shows: asset code, highway, category, current reflectivity, PHI score, status (GREEN/YELLOW/RED), RUL.
- Click any asset to see full details.
- Role‑based access (ADMIN, INSPECTOR, VIEWER) – only ADMIN/INSPECTOR can add new assets.
- Add new asset form (complete with all required fields).

### 4. Dashboard

- Total asset count (real‑time from database).
- Flagged‑for‑replacement count (based on reflectivity below warning threshold).
- Health status distribution (pie chart – though currently shows only one segment due to missing `latestPHI` on many assets; but per‑asset prediction works).
- Category breakdown bar chart.

### 5. JWT Authentication

- Login with any credentials (mock – can be replaced with real user DB).
- Three roles available (ADMIN, INSPECTOR, VIEWER).
- Token stored in localStorage, sent with every API request.
- AuthGuard middleware protects all API routes.

### 6. Predictive Analysis API (REST)

- `POST /api/v1/predict-maintenance` accepts a list of asset IDs (or asset codes) and returns full PHI analysis for each.
- Batch limit: 500 assets.
- Automatically saves the latest PHI snapshot to the asset record.
- Returns flagged assets and safety alerts.

### 7. Bulk Data Seeding

- Script `seed-balanced.js` generates 500+ assets with controlled distribution (20% RED, 30% YELLOW, 50% GREEN) based on IRC thresholds.
- Uses realistic coordinates, highway numbers, and inspection dates.

### 8. Frontend Routing & UI

- Tailwind CSS for styling.
- React Router for navigation (Dashboard, Assets, Predict Maintenance, Login, Add Asset).
- Responsive design (works on mobile browsers for basic viewing).

---

## 🧪 Partial / In‑Progress Features

These features have been coded but are **not yet fully integrated or tested** in the current deployment:

- **Drive & Scan (Auto‑Capture)** – The React component `DriveScan.jsx` exists and can start camera, capture every 5 seconds, analyse brightness, and flag low‑brightness frames. However, the backend `/drive/flag` endpoint needs to be fully tested with Cloudinary upload.  
  _Status:_ Code present, but not part of the core demo due to time constraints.

- **Google Maps Integration** – A map component (`AssetMap.jsx`) shows markers for assets, but the API key must be correctly set in `client/.env`. The current demo may show a warning if the key is missing.

- **OpenWeatherMap Integration** – The `predictiveEngine.js` has a `getCurrentWeather` function, but it is not called by default; weather state is currently passed manually in the request.

- **Cloudinary Upload** – The DriveScan component uploads images to Cloudinary, but an unsigned upload preset named `reflectoscan` must be created in the Cloudinary dashboard. Without it, uploads fail silently.

> **Note to evaluators**: The core prediction engine and asset management are fully working. The extra features (auto‑capture, maps, weather) are coded and ready but would take a few hours to fully stabilise. Given the time limit, I focused on proving the predictive health model – which is the heart of the hackathon requirement.

---

## 🚀 How to Run the Application (Local)

### Prerequisites

- Node.js ≥18
- MongoDB Atlas account (free tier) or local MongoDB
- (Optional) Cloudinary account for image uploads
- (Optional) Google Maps API key and OpenWeatherMap API key

### Steps

### Install dependencies

- in both client and server directory
- npm install
- in server terminal
- npm run server
- in client terminal
- npm run dev
"# Retroreflectivity" 
