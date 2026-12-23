import express from 'express';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

import { db } from './db.js';
import { hashPassword, verifyPassword, newToken } from './auth.js';
import { searchPlaces, getRoute, GeoError } from './geo.js';
import { quoteAllTiers, priceRide, getTier, dueStatus, pickDemoDriver, STATUS_LABELS } from './rides.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 4000);
const SESSION_COOKIE = 'hr_session';
const SESSION_DAYS = 30;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const nowIso = () => new Date().toISOString();

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function setSession(res, userId) {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    token,
    userId,
    nowIso(),
    expires
  );
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_DAYS * 864e5,
    path: '/'
  });
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie || '')[SESSION_COOKIE];
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.created_at, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token = ?`
    )
    .get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at };
}

function requireUser(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in first.' });
  req.user = user;
  next();
}

// Small in-memory rate limiter, per IP + bucket.
const buckets = new Map();
function rateLimit(bucket, max, windowMs) {
  return (req, res, next) => {
    const key = `${bucket}:${req.ip}`;
    const now = Date.now();
    const entry = buckets.get(key);
    if (!entry || now > entry.reset) {
      buckets.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      const wait = Math.ceil((entry.reset - now) / 1000);
      return res.status(429).json({ error: `Too many attempts. Try again in ${wait}s.` });
    }
    next();
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanPlace(p) {
  if (!p || typeof p !== 'object') return null;
  const lat = Number(p.lat);
  const lon = Number(p.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const label = String(p.label || '').trim().slice(0, 120);
  if (!label) return null;
  return { label, address: String(p.address || '').trim().slice(0, 300), lat, lon };
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

app.post('/api/auth/signup', rateLimit('signup', 10, 10 * 60 * 1000), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const name = String(req.body?.name || '').trim().slice(0, 60);

  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (!name) return res.status(400).json({ error: 'Enter your name.' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'An account with that email already exists. Sign in instead.' });

  const id = randomUUID();
  db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    email,
    name,
    hashPassword(password),
    nowIso()
  );
  setSession(res, id);
  res.json({ user: { id, email, name } });
});

app.post('/api/auth/login', rateLimit('login', 20, 10 * 60 * 1000), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const row = db.prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?').get(email);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password.' });
  }
  setSession(res, row.id);
  res.json({ user: { id: row.id, email: row.email, name: row.name } });
});

// Seeded demo account, so a first look needs no sign-up.
app.post('/api/auth/demo', rateLimit('demo', 20, 10 * 60 * 1000), (req, res) => {
  const email = 'rider@example.com';
  let row = db.prepare('SELECT id, email, name FROM users WHERE email = ?').get(email);
  if (!row) {
    const id = randomUUID();
    db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
      id,
      email,
      'Demo Rider',
      hashPassword('herride123'),
      nowIso()
    );
    row = { id, email, name: 'Demo Rider' };
  }
  setSession(res, row.id);
  res.json({ user: { id: row.id, email: row.email, name: row.name } });
});

app.post('/api/auth/logout', (req, res) => {
  const token = parseCookies(req.headers.cookie || '')[SESSION_COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: currentUser(req) });
});

app.patch('/api/me', requireUser, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (!name) return res.status(400).json({ error: 'Enter a display name.' });
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
  res.json({ user: { ...req.user, name } });
});

/* ------------------------------------------------------------------ */
/* Favorites                                                           */
/* ------------------------------------------------------------------ */

app.get('/api/favorites', requireUser, (req, res) => {
  const rows = db
    .prepare('SELECT id, label, address, lat, lon, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  res.json({ favorites: rows });
});

app.post('/api/favorites', requireUser, (req, res) => {
  const place = cleanPlace(req.body);
  if (!place) return res.status(400).json({ error: 'Pick a place from the search results first.' });

  const dup = db
    .prepare('SELECT id FROM favorites WHERE user_id = ? AND label = ? AND ABS(lat - ?) < 1e-6 AND ABS(lon - ?) < 1e-6')
    .get(req.user.id, place.label, place.lat, place.lon);
  if (dup) return res.status(409).json({ error: 'That place is already in your favorites.' });

  const id = randomUUID();
  db.prepare(
    'INSERT INTO favorites (id, user_id, label, address, lat, lon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, req.user.id, place.label, place.address, place.lat, place.lon, nowIso());

  res.json({ favorite: { id, ...place, created_at: nowIso() } });
});

app.delete('/api/favorites/:id', requireUser, (req, res) => {
  const info = db.prepare('DELETE FROM favorites WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'That favorite was not found.' });
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Places + routing + quote                                            */
/* ------------------------------------------------------------------ */

app.get('/api/places/search', rateLimit('places', 60, 60 * 1000), async (req, res, next) => {
  try {
    const places = await searchPlaces(req.query.q);
    res.json({ places });
  } catch (err) {
    next(err);
  }
});

app.post('/api/quote', async (req, res, next) => {
  try {
    const from = cleanPlace(req.body?.from);
    const to = cleanPlace(req.body?.to);
    if (!from || !to) return res.status(400).json({ error: 'Choose a pickup and a destination.' });

    const route = await getRoute(from, to);
    res.json({
      distanceM: route.distanceM,
      durationS: route.durationS,
      geometry: route.geometry,
      tiers: quoteAllTiers(route.distanceM, route.durationS)
    });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* Rides                                                               */
/* ------------------------------------------------------------------ */

function serializeRide(row) {
  return {
    id: row.id,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status] || row.status,
    tier: { id: row.tier_id, name: row.tier_name },
    pickup: { label: row.pickup_label, address: row.pickup_address, lat: row.pickup_lat, lon: row.pickup_lon },
    drop: { label: row.drop_label, address: row.drop_address, lat: row.drop_lat, lon: row.drop_lon },
    distanceM: row.distance_m,
    durationS: row.duration_s,
    price: row.price_egp,
    priceBreakdown: JSON.parse(row.price_breakdown),
    geometry: row.route_geometry ? JSON.parse(row.route_geometry) : null,
    demoDriver: row.demo_driver ? JSON.parse(row.demo_driver) : null,
    timeline: JSON.parse(row.timeline),
    createdAt: row.created_at
  };
}

/** Move a ride forward if enough time has passed, and save the change. */
function refreshRide(row) {
  const next = dueStatus(row);
  if (!next) return row;
  const timeline = JSON.parse(row.timeline);
  timeline.push({ status: next, at: nowIso() });
  const demoDriver =
    next === 'driver_assigned' && !row.demo_driver ? JSON.stringify(pickDemoDriver(row.id)) : row.demo_driver;
  db.prepare('UPDATE rides SET status = ?, timeline = ?, demo_driver = ? WHERE id = ?').run(
    next,
    JSON.stringify(timeline),
    demoDriver,
    row.id
  );
  return db.prepare('SELECT * FROM rides WHERE id = ?').get(row.id);
}

app.post('/api/rides', requireUser, rateLimit('rides', 30, 60 * 1000), async (req, res, next) => {
  try {
    const from = cleanPlace(req.body?.pickup);
    const to = cleanPlace(req.body?.drop);
    const tierId = String(req.body?.tierId || '');
    if (!from || !to) return res.status(400).json({ error: 'Choose a pickup and a destination.' });
    const tier = getTier(tierId);
    if (!tier) return res.status(400).json({ error: 'Choose a ride type.' });

    // Price is computed here from the real route, never taken from the client.
    const route = await getRoute(from, to);
    const price = priceRide(route.distanceM, route.durationS, tierId);

    const id = randomUUID();
    const createdAt = nowIso();
    const timeline = JSON.stringify([{ status: 'requested', at: createdAt }]);

    db.prepare(
      `INSERT INTO rides (
         id, user_id, status, tier_id, tier_name,
         pickup_label, pickup_address, pickup_lat, pickup_lon,
         drop_label, drop_address, drop_lat, drop_lon,
         distance_m, duration_s, price_egp, price_breakdown, route_geometry,
         demo_driver, timeline, created_at
       ) VALUES (?, ?, 'requested', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
    ).run(
      id,
      req.user.id,
      tier.id,
      tier.name,
      from.label,
      from.address,
      from.lat,
      from.lon,
      to.label,
      to.address,
      to.lat,
      to.lon,
      route.distanceM,
      route.durationS,
      price.total,
      JSON.stringify(price),
      JSON.stringify(route.geometry),
      timeline,
      createdAt
    );

    res.json({ ride: serializeRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

app.get('/api/rides', requireUser, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM rides WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(req.user.id)
    .map(refreshRide);
  res.json({ rides: rows.map(serializeRide) });
});

app.get('/api/rides/:id', requireUser, (req, res) => {
  const row = db.prepare('SELECT * FROM rides WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Ride not found.' });
  res.json({ ride: serializeRide(refreshRide(row)) });
});

app.post('/api/rides/:id/cancel', requireUser, (req, res) => {
  const row = db.prepare('SELECT * FROM rides WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Ride not found.' });
  const current = refreshRide(row);
  if (!['requested', 'searching', 'driver_assigned'].includes(current.status)) {
    return res.status(409).json({ error: `You cannot cancel a ride that is ${current.statusLabel || current.status}.` });
  }
  const timeline = JSON.parse(current.timeline);
  timeline.push({ status: 'canceled', at: nowIso() });
  db.prepare('UPDATE rides SET status = ?, timeline = ? WHERE id = ?').run('canceled', JSON.stringify(timeline), row.id);
  res.json({ ride: serializeRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(row.id)) });
});

/* ------------------------------------------------------------------ */
/* Errors + static client                                              */
/* ------------------------------------------------------------------ */

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));

app.use((err, req, res, next) => {
  if (err instanceof GeoError) return res.status(err.status || 502).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) =>
    res.type('text').send('Her Ride API is running. Build the client first with: npm run build')
  );
}

/** Every non-internal IPv4 address, so the phone URL can be printed on start. */
function lanAddresses() {
  const out = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) out.push(net.address);
    }
  }
  return out;
}

// Bind on every interface so a phone on the same Wi-Fi can reach it.
const HOST = process.env.HOST || '0.0.0.0';

if (!process.env.VERCEL) {
  app.listen(PORT, HOST, () => {
    console.log(`\n  Her Ride is running on port ${PORT}`);
    console.log(`  This machine:   http://localhost:${PORT}`);
    for (const ip of lanAddresses()) {
      console.log(`  Phone (Wi-Fi):  http://${ip}:${PORT}`);
    }
    console.log('');
  });
}

export default app;
