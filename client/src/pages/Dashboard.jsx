import { useEffect, useState } from 'react'
import { getDashboardSummary } from '../api/apiService'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts'

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardSummary()
      .then((res) => {
        setSummary(res.data.summary)
        setLoading(false)
      })
      .catch((err) => console.error(err))
  }, [])

  if (loading) return <div>Loading dashboard...</div>

  const healthData = summary.healthBreakdown.map((h) => ({
    name: h._id,
    value: h.assetCount,
  }))
  const COLORS = { GREEN: '#22c55e', YELLOW: '#f59e0b', RED: '#ef4444' }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-4 shadow rounded">
          <p className="text-gray-500">Total Assets</p>
          <p className="text-3xl font-bold">{summary.totalAssets}</p>
        </div>
        <div className="bg-white p-4 shadow rounded">
          <p className="text-gray-500">Flagged for Replacement</p>
          <p className="text-3xl font-bold text-red-600">
            {summary.flaggedForReplace}
          </p>
        </div>
        <div className="bg-white p-4 shadow rounded">
          <p className="text-gray-500">Average PHI</p>
          <p className="text-3xl font-bold">
            {summary.avgPHI?.toFixed(1) || 'N/A'}
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white p-4 shadow rounded">
          <h2 className="text-lg font-semibold mb-3">
            Health Status Distribution
          </h2>
          <PieChart width={300} height={300}>
            <Pie
              data={healthData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              label
            >
              {healthData.map((entry, idx) => (
                <Cell key={idx} fill={COLORS[entry.name] || '#aaa'} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </div>
        <div className="bg-white p-4 shadow rounded">
          <h2 className="text-lg font-semibold mb-3">Category Breakdown</h2>
          <BarChart width={400} height={250} data={summary.categoryBreakdown}>
            <XAxis dataKey="_id" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="count" fill="#3b82f6" />
          </BarChart>
        </div>
      </div>
    </div>
  )
}
