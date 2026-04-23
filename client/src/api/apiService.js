import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
})

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auth
export const login = (username, password) =>
  api.post('/auth/login', { username, password })

// Dashboard summary
export const getDashboardSummary = () => api.get('/dashboard-summary')

// Assets list with filters
export const getAssets = (params) => api.get('/assets', { params })

// Single asset
export const getAssetById = (id) => api.get(`/assets/${id}`)

// Run predictive analysis on asset(s)
export const predictMaintenance = (assetIds, weatherState, corrosionZone) =>
  api.post('/predict-maintenance', { assetIds, weatherState, corrosionZone })

// Create new asset (Admin/Inspector)
export const createAsset = (assetData) => api.post('/assets', assetData)
