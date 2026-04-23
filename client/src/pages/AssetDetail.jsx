import { useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getAssetById } from '../api/apiService'

export default function AssetDetail() {
  const { assetId } = useParams()
  const [asset, setAsset] = useState(null)
  useEffect(() => {
    getAssetById(assetId).then((res) => setAsset(res.data.asset))
  }, [assetId])
  if (!asset) return <div>Loading...</div>
  return (
    <div className="bg-white p-6 rounded shadow">
      <h1 className="text-2xl font-bold mb-4">{asset.assetCode}</h1>
      <div className="grid grid-cols-2 gap-4">
        <p>
          <strong>Highway:</strong> {asset.highwayNumber}
        </p>
        <p>
          <strong>Km Marker:</strong> {asset.kmMarker}
        </p>
        <p>
          <strong>Category:</strong> {asset.ircCategory}
        </p>
        <p>
          <strong>Reflectivity:</strong> {asset.currentReflectivity} cd/lx/m²
        </p>
        <p>
          <strong>PHI Score:</strong> {asset.latestPHI?.phiScore}
        </p>
        <p>
          <strong>RUL:</strong> {asset.latestPHI?.rulMonths} months
        </p>
        <p>
          <strong>Action:</strong> {asset.latestPHI?.maintenanceAction}
        </p>
        <p>
          <strong>Flagged:</strong>{' '}
          {asset.isFlaggedForReplacement ? 'Yes' : 'No'}
        </p>
      </div>
    </div>
  )
}
