import { useState, useRef, useEffect } from 'react'

export default function DriveScan() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [streaming, setStreaming] = useState(false)
  const [captureInterval, setCaptureInterval] = useState(null)
  const [flags, setFlags] = useState([])
  const [location, setLocation] = useState(null)
  const [analysisEnabled, setAnalysisEnabled] = useState(true)

  // --- Cloudinary upload (uses VITE_CLOUDINARY_CLOUD_NAME from .env) ---
  const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
  const UPLOAD_PRESET = 'reflectoscan' // create unsigned preset in Cloudinary dashboard

  const uploadToCloudinary = async (base64Image) => {
    if (!CLOUD_NAME) return ''
    const formData = new FormData()
    formData.append('file', base64Image)
    formData.append('upload_preset', UPLOAD_PRESET)
    try {
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        {
          method: 'POST',
          body: formData,
        },
      )
      const data = await res.json()
      return data.secure_url || ''
    } catch (err) {
      console.warn('Cloudinary upload failed', err)
      return ''
    }
  }

  // --- Camera start ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        setStreaming(true)
        startGPS()
        const interval = setInterval(captureAndAnalyze, 5000)
        setCaptureInterval(interval)
      }
    } catch (err) {
      alert('Camera error: ' + err.message)
    }
  }

  // --- GPS tracking ---
  const startGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          })
        },
        (err) => console.warn('GPS error:', err),
        { enableHighAccuracy: true, maximumAge: 1000 },
      )
    }
  }

  // --- Capture image from video ---
  const captureImage = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return null
    const context = canvas.getContext('2d')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8)
  }

  // --- Brightness analysis (proxy for retroreflectivity) ---
  const analyzeBrightness = (imageDataURL) => {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        let totalBrightness = 0
        for (let i = 0; i < imageData.data.length; i += 4) {
          const brightness =
            (imageData.data[i] +
              imageData.data[i + 1] +
              imageData.data[i + 2]) /
            3
          totalBrightness += brightness
        }
        const avgBrightness = totalBrightness / (imageData.data.length / 4)
        resolve({ avgBrightness, isLowReflectivity: avgBrightness < 100 })
      }
      img.src = imageDataURL
    })
  }

  // --- Capture, analyze, upload, flag ---
  const captureAndAnalyze = async () => {
    if (!analysisEnabled) return
    const imageData = captureImage()
    if (!imageData || !location) return

    const { avgBrightness, isLowReflectivity } =
      await analyzeBrightness(imageData)
    let imageUrl = ''
    if (isLowReflectivity) {
      imageUrl = await uploadToCloudinary(imageData)
      // Send flag to backend
      try {
        await fetch('/api/v1/drive/flag', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            lat: location.lat,
            lng: location.lng,
            brightness: avgBrightness,
            imageUrl,
            weather: 'DRY_DAY', // can be replaced with real weather
            corrosionZone: 'URBAN_HIGHWAY',
          }),
        })
      } catch (e) {
        console.warn('Flag backend error', e)
      }
    }

    const newFlag = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      location: { lat: location.lat, lng: location.lng },
      brightness: Math.round(avgBrightness),
      status: isLowReflectivity ? '⚠️ POOR RETROREFLECTIVITY' : '✅ GOOD',
      imageUrl: imageUrl.slice(0, 80) + '...',
    }
    setFlags((prev) => [newFlag, ...prev].slice(0, 50))
  }

  const stopScan = () => {
    if (captureInterval) clearInterval(captureInterval)
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks()
      tracks.forEach((track) => track.stop())
    }
    setStreaming(false)
    setCaptureInterval(null)
  }

  const exportCSV = () => {
    const headers = [
      'Timestamp',
      'Latitude',
      'Longitude',
      'Brightness',
      'Status',
      'ImageURL',
    ]
    const rows = flags.map((f) => [
      f.timestamp,
      f.location.lat,
      f.location.lng,
      f.brightness,
      f.status,
      f.imageUrl,
    ])
    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `drive-scan-${new Date().toISOString()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    return () => stopScan()
  }, [])

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">
        🚗 Drive & Scan (Auto Capture)
      </h1>
      <div className="mb-4 flex gap-2 flex-wrap">
        {!streaming ? (
          <button
            onClick={startCamera}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Start Camera & Scan
          </button>
        ) : (
          <button
            onClick={stopScan}
            className="bg-red-600 text-white px-4 py-2 rounded"
          >
            Stop Scan
          </button>
        )}
        <button
          onClick={exportCSV}
          disabled={flags.length === 0}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Export CSV
        </button>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={analysisEnabled}
            onChange={(e) => setAnalysisEnabled(e.target.checked)}
          />
          Auto‑flagging enabled
        </label>
      </div>

      <div
        className="relative bg-black rounded overflow-hidden mb-4"
        style={{ maxWidth: '640px', margin: '0 auto' }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-auto"
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        {!streaming && (
          <div className="absolute inset-0 flex items-center justify-center text-white bg-black bg-opacity-50">
            Camera not started
          </div>
        )}
      </div>

      {streaming && location && (
        <div className="bg-gray-100 p-2 rounded text-sm mb-4">
          📍 GPS: {location.lat.toFixed(6)}, {location.lng.toFixed(6)} ±
          {Math.round(location.accuracy)}m
          <br />
          ⏱️ Capturing every 5 seconds
        </div>
      )}

      <div>
        <h2 className="text-xl font-semibold mb-2">
          🚨 Flagged Issues ({flags.length})
        </h2>
        <div className="max-h-96 overflow-y-auto border rounded">
          {flags.length === 0 && (
            <p className="p-4 text-gray-500">
              No flags yet – drive with the app open.
            </p>
          )}
          {flags.map((flag) => (
            <div
              key={flag.id}
              className={`p-3 border-b ${flag.status.includes('POOR') ? 'bg-red-50' : 'bg-green-50'}`}
            >
              <div className="font-mono text-sm">
                {new Date(flag.timestamp).toLocaleTimeString()}
              </div>
              <div>
                📍 {flag.location.lat.toFixed(5)},{' '}
                {flag.location.lng.toFixed(5)}
              </div>
              <div>
                💡 Brightness: {flag.brightness} / 255 → {flag.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 text-xs text-gray-500 bg-gray-100 p-2 rounded">
        🔬 Brightness proxy for retroreflectivity. Low brightness = poor
        reflectivity → auto‑flag. Images uploaded to Cloudinary (if configured).
      </div>
    </div>
  )
}
