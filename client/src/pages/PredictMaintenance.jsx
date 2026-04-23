import { useState } from 'react'
import { predictMaintenance } from '../api/apiService'

export default function PredictMaintenance() {
  const [assetIds, setAssetIds] = useState('')
  const [weather, setWeather] = useState('DRY_DAY')
  const [corrosion, setCorrosion] = useState('RURAL_HIGHWAY')
  const [results, setResults] = useState(null)

  const handlePredict = async () => {
    const ids = assetIds.split(',').map((s) => s.trim())
    const res = await predictMaintenance(ids, weather, corrosion)
    setResults(res.data)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">
        Predictive Maintenance Analysis
      </h1>
      <div className="bg-white p-4 rounded shadow mb-6 space-y-3">
        <input
          type="text"
          placeholder="Asset IDs (comma separated)"
          value={assetIds}
          onChange={(e) => setAssetIds(e.target.value)}
          className="w-full border p-2 rounded"
        />
        <select
          value={weather}
          onChange={(e) => setWeather(e.target.value)}
          className="border p-2 rounded"
        >
          <option>DRY_DAY</option>
          <option>WET_DAY</option>
          <option>WET_NIGHT</option>
          <option>FOGGY</option>
        </select>
        <select
          value={corrosion}
          onChange={(e) => setCorrosion(e.target.value)}
          className="border p-2 rounded"
        >
          <option>RURAL_HIGHWAY</option>
          <option>URBAN_HIGHWAY</option>
          <option>COASTAL_HIGHWAY</option>
          <option>INDUSTRIAL_ZONE</option>
        </select>
        <button
          onClick={handlePredict}
          className="bg-indigo-600 text-white px-4 py-2 rounded"
        >
          Run Analysis
        </button>
      </div>
      {results && (
        <div className="bg-white rounded shadow p-4">
          <p>
            Analysed: {results.analysedCount} assets, Flagged:{' '}
            {results.flaggedCount}
          </p>
          {results.safetyAlerts?.length > 0 && (
            <div className="mt-4 bg-red-50 p-3 rounded">
              <h3 className="font-bold">Immediate Alerts</h3>
              <ul>
                {results.safetyAlerts.map((alert) => (
                  <li key={alert.assetId}>
                    {alert.assetCode} → Reflectivity {alert.reflectivity} →{' '}
                    {alert.action}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4">
            <h3 className="font-bold">First Asset Result Preview</h3>
            <pre className="text-xs bg-gray-100 p-2 overflow-auto">
              {JSON.stringify(results.results[0], null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
