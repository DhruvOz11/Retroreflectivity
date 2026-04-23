import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createAsset } from '../api/apiService'

export default function NewAsset() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    assetCode: '',
    highwayNumber: '',
    kmMarker: '',
    side: 'LEFT',
    ircCategory: 'SIGN_BOARD',
    location: { type: 'Point', coordinates: [0, 0] },
    currentReflectivity: 300,
    lastInspectionDate: new Date().toISOString().split('T')[0],
    corrosionZone: 'RURAL_HIGHWAY',
    lastMeasurementWeatherState: 'DRY_DAY',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name === 'lng' || name === 'lat') {
      setFormData((prev) => ({
        ...prev,
        location: {
          ...prev.location,
          coordinates: [
            name === 'lng' ? parseFloat(value) : prev.location.coordinates[0],
            name === 'lat' ? parseFloat(value) : prev.location.coordinates[1],
          ],
        },
      }))
    } else {
      setFormData({ ...formData, [name]: value })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = {
        ...formData,
        kmMarker: Number(formData.kmMarker),
        currentReflectivity: Number(formData.currentReflectivity),
        lastInspectionDate: new Date(formData.lastInspectionDate),
        location: {
          type: 'Point',
          coordinates: formData.location.coordinates,
        },
      }
      await createAsset(payload)
      navigate('/assets')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create asset')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
      <h1 className="text-2xl font-bold mb-4">Add New Highway Asset</h1>
      {error && (
        <div className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-medium">
            Asset Code (e.g., NH-48-KM-234-SB-001)
          </label>
          <input
            type="text"
            name="assetCode"
            required
            value={formData.assetCode}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Highway Number</label>
            <input
              type="text"
              name="highwayNumber"
              required
              value={formData.highwayNumber}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />
          </div>
          <div>
            <label>Km Marker</label>
            <input
              type="number"
              name="kmMarker"
              required
              value={formData.kmMarker}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Side</label>
            <select
              name="side"
              value={formData.side}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option>LEFT</option>
              <option>RIGHT</option>
              <option>MEDIAN</option>
              <option>OVERHEAD</option>
            </select>
          </div>
          <div>
            <label>IRC Category</label>
            <select
              name="ircCategory"
              value={formData.ircCategory}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option>SIGN_BOARD</option>
              <option>PAVEMENT_MARKING</option>
              <option>ROAD_STUD</option>
              <option>DELINEATOR</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Longitude (e.g., 77.1025)</label>
            <input
              type="number"
              step="any"
              name="lng"
              required
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />
          </div>
          <div>
            <label>Latitude (e.g., 28.7041)</label>
            <input
              type="number"
              step="any"
              name="lat"
              required
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Current Reflectivity (cd/lx/m²)</label>
            <input
              type="number"
              name="currentReflectivity"
              required
              value={formData.currentReflectivity}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />
          </div>
          <div>
            <label>Last Inspection Date</label>
            <input
              type="date"
              name="lastInspectionDate"
              required
              value={formData.lastInspectionDate}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Corrosion Zone</label>
            <select
              name="corrosionZone"
              value={formData.corrosionZone}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option>RURAL_HIGHWAY</option>
              <option>URBAN_HIGHWAY</option>
              <option>COASTAL_HIGHWAY</option>
              <option>INDUSTRIAL_ZONE</option>
              <option>MOUNTAIN_HIGHWAY</option>
            </select>
          </div>
          <div>
            <label>Weather at Inspection</label>
            <select
              name="lastMeasurementWeatherState"
              value={formData.lastMeasurementWeatherState}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option>DRY_DAY</option>
              <option>DRY_NIGHT</option>
              <option>WET_DAY</option>
              <option>WET_NIGHT</option>
              <option>FOGGY</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-indigo-600 text-white px-4 py-2 rounded w-full"
        >
          {loading ? 'Creating...' : 'Create Asset'}
        </button>
      </form>
    </div>
  )
}
