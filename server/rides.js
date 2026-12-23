/**
 * Ride tiers, distance-based pricing, and the ride status lifecycle.
 *
 * The fare is computed from the real OSRM distance and duration, not fixed
 * numbers: base fare + distance charge + time charge, per tier.
 */

export const TIERS = [
  {
    id: 'women_only',
    name: 'Women Only',
    subtitle: 'Simple - Everyday rides',
    base: 20,
    perKm: 9.5,
    perMin: 1.2,
    minFare: 35
  },
  {
    id: 'women_comfort',
    name: 'Women Comfort',
    subtitle: 'Spacious - More comfort',
    base: 30,
    perKm: 12.5,
    perMin: 1.6,
    minFare: 50
  },
  {
    id: 'ladies_plus',
    name: 'Ladies Plus',
    subtitle: 'Luxury - Extra space',
    base: 42,
    perKm: 15.5,
    perMin: 2.0,
    minFare: 70
  }
];

export function getTier(id) {
  return TIERS.find((t) => t.id === id) || null;
}

const r1 = (n) => Math.round(n * 10) / 10;

export function priceRide(distanceM, durationS, tierId) {
  const tier = getTier(tierId);
  if (!tier) return null;

  const km = Math.max(0, distanceM) / 1000;
  const minutes = Math.max(0, durationS) / 60;

  const distanceCharge = km * tier.perKm;
  const timeCharge = minutes * tier.perMin;
  const subtotal = tier.base + distanceCharge + timeCharge;
  const total = Math.max(subtotal, tier.minFare);

  return {
    base: r1(tier.base),
    distanceCharge: r1(distanceCharge),
    timeCharge: r1(timeCharge),
    subtotal: r1(subtotal),
    minimumApplied: total > subtotal + 0.05,
    minFare: tier.minFare,
    total: r1(total),
    currency: 'EGP',
    km: Math.round(km * 10) / 10,
    minutes: Math.round(minutes)
  };
}

export function quoteAllTiers(distanceM, durationS) {
  return TIERS.map((t) => ({
    id: t.id,
    name: t.name,
    subtitle: t.subtitle,
    price: priceRide(distanceM, durationS, t.id)
  }));
}

/* ------------------------------------------------------------------ */
/* Ride status lifecycle                                               */
/* ------------------------------------------------------------------ */

export const STATUS_FLOW = [
  { status: 'requested', atMs: 0 },
  { status: 'searching', atMs: 4000 },
  { status: 'driver_assigned', atMs: 12000 },
  { status: 'on_trip', atMs: 30000 },
  { status: 'completed', atMs: 70000 }
];

export const STATUS_LABELS = {
  requested: 'Ride requested',
  searching: 'Finding a driver',
  driver_assigned: 'Driver assigned',
  on_trip: 'On the trip',
  completed: 'Completed',
  canceled: 'Canceled'
};

const DEMO_DRIVERS = [
  { name: 'Nour H.', car: 'Pink Toyota Corolla', plate: 'CAI 4821', rating: 4.9 },
  { name: 'Salma A.', car: 'White Hyundai Elantra', plate: 'CAI 7713', rating: 4.8 },
  { name: 'Mariam K.', car: 'Pink Kia Cerato', plate: 'GIZ 2094', rating: 5.0 }
];

export function pickDemoDriver(rideId) {
  let h = 0;
  for (const ch of rideId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return DEMO_DRIVERS[h % DEMO_DRIVERS.length];
}

/**
 * Work out what the status should be now, based on when the ride was booked.
 * Returns the new status when it changed, or null when nothing changed.
 */
export function dueStatus(ride, now = Date.now()) {
  if (ride.status === 'canceled' || ride.status === 'completed') return null;
  const elapsed = now - new Date(ride.created_at).getTime();
  let target = STATUS_FLOW[0].status;
  for (const step of STATUS_FLOW) {
    if (elapsed >= step.atMs) target = step.status;
  }
  return target === ride.status ? null : target;
}
