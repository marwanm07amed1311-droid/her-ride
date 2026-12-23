/**
 * Real geography, free and key-less:
 *  - Nominatim (OpenStreetMap) for address search
 *  - OSRM public routing for the actual driving route, distance and duration
 *
 * Both are polite public services, so results are cached and Nominatim calls
 * are throttled to at most one per second, as its usage policy requires.
 */

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const OSRM = 'https://router.project-osrm.org';
const USER_AGENT = 'HerRide/1.0 (student demo app)';

// Cairo + Giza area, used to bias address search toward the city.
const CAIRO_VIEWBOX = '30.90,30.20,31.55,29.85'; // left,top,right,bottom

const cache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function cacheGet(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expires) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function cacheSet(key, value) {
  if (cache.size > 500) cache.clear();
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
}

let lastNominatimCall = 0;
async function throttleNominatim() {
  const wait = 1100 - (Date.now() - lastNominatimCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNominatimCall = Date.now();
}

export class GeoError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

/** Address search returning real places. */
export async function searchPlaces(query) {
  const q = String(query || '').trim();
  if (q.length < 3) return [];

  const key = `s:${q.toLowerCase()}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  await throttleNominatim();

  const url =
    `${NOMINATIM}/search?format=jsonv2&q=${encodeURIComponent(q)}` +
    `&limit=6&addressdetails=1&accept-language=en&countrycodes=eg&viewbox=${CAIRO_VIEWBOX}&bounded=0`;

  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  } catch {
    throw new GeoError('Address search is unreachable right now. Check your internet connection.');
  }
  if (!res.ok) throw new GeoError(`Address search failed (${res.status}). Try again in a moment.`);

  const rows = await res.json();
  const places = (Array.isArray(rows) ? rows : []).map((r) => {
    const parts = String(r.display_name || '').split(',').map((s) => s.trim());
    return {
      id: String(r.place_id),
      label: parts.slice(0, 2).join(', ') || r.name || q,
      address: r.display_name,
      lat: Number(r.lat),
      lon: Number(r.lon)
    };
  });

  cacheSet(key, places);
  return places;
}

/** Real driving route between two points. */
export async function getRoute(from, to) {
  if (!from || !to) throw new GeoError('Both a pickup and a destination are required.', 400);
  const coords = [
    [Number(from.lon), Number(from.lat)],
    [Number(to.lon), Number(to.lat)]
  ];
  if (coords.flat().some((n) => !Number.isFinite(n))) {
    throw new GeoError('Invalid coordinates.', 400);
  }

  const key = `r:${coords[0].join(',')};${coords[1].join(',')}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const url = `${OSRM}/route/v1/driving/${coords[0].join(',')};${coords[1].join(',')}?overview=full&geometries=geojson&alternatives=false&steps=false`;

  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  } catch {
    throw new GeoError('The routing service is unreachable right now. Check your internet connection.');
  }
  if (!res.ok) throw new GeoError(`The routing service failed (${res.status}). Try again in a moment.`);

  const data = await res.json();
  const route = data?.routes?.[0];
  if (data?.code !== 'Ok' || !route) {
    throw new GeoError('No drivable route was found between those two places. Try a different destination.');
  }

  const result = {
    distanceM: Math.round(route.distance),
    durationS: Math.round(route.duration),
    geometry: route.geometry // GeoJSON LineString in [lon, lat]
  };
  cacheSet(key, result);
  return result;
}
