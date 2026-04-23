import { Link, Outlet, useNavigate } from 'react-router-dom'

export default function Layout() {
  const navigate = useNavigate()
  const logout = () => {
    localStorage.removeItem('token')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-indigo-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex space-x-8">
              <Link
                to="/dashboard"
                className="flex items-center font-bold text-xl"
              >
                ReflectoScan AI
              </Link>
              <Link
                to="/dashboard"
                className="flex items-center hover:bg-indigo-600 px-3 rounded"
              >
                Dashboard
              </Link>
              <Link
                to="/assets"
                className="flex items-center hover:bg-indigo-600 px-3 rounded"
              >
                Assets
              </Link>
              <Link
                to="/predict"
                className="flex items-center hover:bg-indigo-600 px-3 rounded"
              >
                Predict Maintenance
              </Link>
            </div>
            <button
              onClick={logout}
              className="bg-red-500 hover:bg-red-600 px-4 rounded"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
