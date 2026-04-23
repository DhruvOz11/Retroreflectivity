import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/apiService'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('VIEWER')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const res = await login(username, password, role)
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify({ role: res.data.user.role }))
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6">ReflectoScan AI Login</h2>
        {error && <div className="bg-red-100 p-2 rounded mb-4">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full p-2 border rounded mb-3"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 border rounded mb-3"
            required
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full p-2 border rounded mb-4"
          >
            <option value="ADMIN">Admin</option>
            <option value="INSPECTOR">Inspector</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2 rounded"
          >
            Login
          </button>
        </form>
        <p className="text-xs text-gray-500 mt-4 text-center">
          Demo: any username/password. Role affects permissions.
        </p>
      </div>
    </div>
  )
}
