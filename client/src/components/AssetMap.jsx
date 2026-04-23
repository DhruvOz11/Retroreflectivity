import { useEffect, useRef } from 'react'

export default function AssetMap({ assets, center }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)

  useEffect(() => {
    if (!window.google || !center) return
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center: { lat: center.lat, lng: center.lng },
        zoom: 12,
      })
    }
    // Add markers
    assets.forEach((asset) => {
      const pos = {
        lat: asset.location.coordinates[1],
        lng: asset.location.coordinates[0],
      }
      new window.google.maps.Marker({
        position: pos,
        map: mapInstanceRef.current,
        title: asset.assetCode,
        icon:
          asset.latestPHI?.healthStatusCode === 'RED'
            ? 'http://maps.google.com/mapfiles/ms/icons/red-dot.png'
            : 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
      })
    })
  }, [assets, center])

  return <div ref={mapRef} style={{ width: '100%', height: '400px' }}></div>
}
