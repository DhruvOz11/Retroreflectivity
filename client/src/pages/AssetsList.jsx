import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAssets } from '../api/apiService'

export default function AssetsList() {
  const [assets, setAssets] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    highway: '',
    category: '',
    status: '',
  })

  const fetchAssets = () => {
    getAssets(filters).then((res) => {
      setAssets(res.data.assets)
      setLoading(false)
    })
  }

  useEffect(() => {
    fetchAssets()
  }, [filters])

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Highway Assets</h1>
        <Link
          to="/assets/new"
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          + New Asset
        </Link>
      </div>
      <div className="bg-white p-4 rounded shadow mb-6 flex gap-4 flex-wrap">
        <input
          placeholder="Highway (NH-48)"
          value={filters.highway}
          onChange={(e) => setFilters({ ...filters, highway: e.target.value })}
          className="border p-2 rounded"
        />
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="border p-2 rounded"
        >
          <option value="">All Categories</option>
          <option>SIGN_BOARD</option>
          <option>PAVEMENT_MARKING</option>
          <option>ROAD_STUD</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="border p-2 rounded"
        >
          <option value="">All Status</option>
          <option>GREEN</option>
          <option>YELLOW</option>
          <option>RED</option>
        </select>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white shadow rounded overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3">Asset Code</th>
                <th>Highway</th>
                <th>Category</th>
                <th>Reflectivity</th>
                <th>PHI</th>
                <th>Status</th>
                <th>RUL (months)</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr
                  key={a._id}
                  className="border-t hover:bg-gray-50 cursor-pointer"
                  onClick={() => (window.location.href = `/assets/${a._id}`)}
                >
                  <td className="p-3">{a.assetCode}</td>
                  <td>{a.highwayNumber}</td>
                  <td>{a.ircCategory}</td>
                  <td>{a.currentReflectivity}</td>
                  <td>{a.latestPHI?.phiScore ?? '-'}</td>
                  <td>
                    <span
                      className={`px-2 py-1 rounded text-white ${a.latestPHI?.healthStatusCode === 'GREEN' ? 'bg-green-500' : a.latestPHI?.healthStatusCode === 'YELLOW' ? 'bg-yellow-500' : 'bg-red-500'}`}
                    >
                      {a.latestPHI?.healthStatusCode || 'N/A'}
                    </span>
                  </td>
                  <td>{a.latestPHI?.rulMonths ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
