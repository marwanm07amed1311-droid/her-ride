import { useEffect, useRef } from 'react';
import L from 'leaflet';

const PIN_SVG = (fill) => `
<svg viewBox="0 0 30 40" width="30" height="40" xmlns="http://www.w3.org/2000/svg">
  <path d="M15 0C6.7 0 0 6.6 0 14.8 0 25.9 15 40 15 40s15-14.1 15-25.2C30 6.6 23.3 0 15 0Z" fill="${fill}"/>
  <circle cx="15" cy="14.6" r="5.4" fill="#fff"/>
</svg>`;

function pinIcon(fill) {
  return L.divIcon({
    className: 'hr-pin',
    html: PIN_SVG(fill),
    iconSize: [30, 40],
    iconAnchor: [15, 39]
  });
}

/**
 * Real OpenStreetMap map with Leaflet: OSM tiles, pickup/destination markers
 * and the real OSRM route drawn as a line.
 */
export default function MapView({ pickup, drop, geometry, className = 'map' }) {
  const holder = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef(null);

  useEffect(() => {
    const map = L.map(holder.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false
    }).setView([30.0459, 31.2243], 12);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    layersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 220);

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;

    layers.clearLayers();

    if (pickup) L.marker([pickup.lat, pickup.lon], { icon: pinIcon('#C2145C'), title: pickup.label }).addTo(layers);
    if (drop) L.marker([drop.lat, drop.lon], { icon: pinIcon('#221129'), title: drop.label }).addTo(layers);

    if (geometry?.coordinates?.length) {
      const latlngs = geometry.coordinates.map(([lon, lat]) => [lat, lon]);
      L.polyline(latlngs, { color: '#C2145C', weight: 5, opacity: 0.92, lineCap: 'round' }).addTo(layers);
      map.fitBounds(L.latLngBounds(latlngs), { padding: [34, 34] });
    } else if (pickup && drop) {
      map.fitBounds(
        L.latLngBounds([
          [pickup.lat, pickup.lon],
          [drop.lat, drop.lon]
        ]),
        { padding: [40, 40] }
      );
    } else if (pickup) {
      map.setView([pickup.lat, pickup.lon], 14);
    } else if (drop) {
      map.setView([drop.lat, drop.lon], 14);
    }
  }, [pickup, drop, geometry]);

  return <div className={className} ref={holder} />;
}
