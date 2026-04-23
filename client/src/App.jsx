import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import DriveScan from './pages/DriveScan'
import NewAsset from './pages/NewAsset'
import Dashboard from './pages/Dashboard'
import AssetsList from './pages/AssetsList'
import AssetDetail from './pages/AssetDetail'
import PredictMaintenance from './pages/PredictMaintenance'
import Layout from './components/Layout'

function PrivateRoute({ children }) {
  const token = localStorage.getItem('token')
  return token ? children : <Navigate to="/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route path="assets/new" element={<NewAsset />} />
          <Route path="drivescan" element={<DriveScan />} />
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="assets" element={<AssetsList />} />
          <Route path="assets/:assetId" element={<AssetDetail />} />
          <Route path="predict" element={<PredictMaintenance />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
