import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import MapView from '../components/MapView.jsx';
import PlaceInput from '../components/PlaceInput.jsx';
import RideSheet from '../components/RideSheet.jsx';
import { CarGlyph, Icon } from '../components/Icons.jsx';

// Fallback sample places (real coordinates) if geocoding is unavailable.
const FALLBACK = {
  pickup: { label: 'Zamalek, Cairo', address: 'Zamalek, Cairo, Egypt', lat: 30.0606, lon: 31.2197 },
  drop: { label: 'Downtown Cairo', address: 'Downtown, Cairo, Egypt', lat: 30.0459, lon: 31.2357 }
};

function km(m) {
  return `${(m / 1000).toFixed(1)} km`;
}
function mins(s) {
  return `${Math.max(1, Math.round(s / 60))} min`;
}
function egp(n) {
  return n.toLocaleString('en-EG', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// The Home screen unmounts when you switch tabs; keep the planned trip so it
// is still there when you come back.
const tripCache = { pickup: null, drop: null, ride: null };

export default function Home({ user, favorites, onFavoritesChange, seed, onSeedUsed, onSeeHistory }) {
  const [pickup, setPickup] = useState(tripCache.pickup);
  const [drop, setDrop] = useState(tripCache.drop);
  const [quote, setQuote] = useState(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [tierId, setTierId] = useState('women_comfort');
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const [ride, setRide] = useState(tripCache.ride);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [savedFlash, setSavedFlash] = useState('');
  const seeded = useRef(false);

  // Keep the cache in step with the planned trip.
  useEffect(() => {
    tripCache.pickup = pickup;
    tripCache.drop = drop;
  }, [pickup, drop]);

  useEffect(() => {
    tripCache.ride = ride;
  }, [ride]);

  // Restore a ride that is still moving after a tab switch.
  useEffect(() => {
    if (tripCache.ride) return;
    let alive = true;
    api
      .rides()
      .then(({ rides }) => {
        const live = rides.find((r) => !['completed', 'canceled'].includes(r.status));
        if (alive && live) setRide(live);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // First load: prefill the two sample places from real geocoding.
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    if (tripCache.pickup && tripCache.drop) return;
    let alive = true;

    async function prefill() {
      try {
        const [a, b] = await Promise.all([
          api.searchPlaces('Zamalek, Cairo').then((r) => r.places[0]).catch(() => null),
          api.searchPlaces('Tahrir Square, Cairo').then((r) => r.places[0]).catch(() => null)
        ]);
        if (!alive) return;
        setPickup(a || FALLBACK.pickup);
        setDrop(b || FALLBACK.drop);
      } catch {
        if (!alive) return;
        setPickup(FALLBACK.pickup);
        setDrop(FALLBACK.drop);
      }
    }
    prefill();
    return () => {
      alive = false;
    };
  }, []);

  // A destination chosen in Favorites.
  useEffect(() => {
    if (seed) {
      setDrop(seed);
      onSeedUsed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  // Ask the server for the real route + distance-based prices.
  useEffect(() => {
    if (!pickup || !drop) {
      setQuote(null);
      setQuoteError('');
      return;
    }
    let alive = true;
    setQuoteBusy(true);
    setQuoteError('');
    api
      .quote(pickup, drop)
      .then((q) => alive && setQuote(q))
      .catch((err) => alive && setQuoteError(err.message))
      .finally(() => alive && setQuoteBusy(false));
    return () => {
      alive = false;
    };
  }, [pickup, drop]);

  const tier = quote?.tiers.find((t) => t.id === tierId) || null;
  const savedDrop = drop
    ? favorites.some((f) => f.label === drop.label && Math.abs(f.lat - drop.lat) < 1e-6)
    : false;

  async function saveDestination() {
    if (!drop || savedDrop) return;
    try {
      await api.addFavorite(drop);
      await onFavoritesChange();
      setSavedFlash('Saved to favorites');
      setTimeout(() => setSavedFlash(''), 2200);
    } catch (err) {
      setSavedFlash(err.message);
      setTimeout(() => setSavedFlash(''), 2600);
    }
  }

  async function bookRide() {
    if (!pickup || !drop || !tier) return;
    setBooking(true);
    setBookError('');
    try {
      const { ride } = await api.createRide(pickup, drop, tier.id);
      setRide(ride);
      setReviewing(false);
      setSheetOpen(true);
    } catch (err) {
      setBookError(err.message);
    } finally {
      setBooking(false);
    }
  }

  function resetRide() {
    setSheetOpen(false);
    setRide(null);
  }

  return (
    <div className="screen">
      <section className="hero">
        <span className="eyebrow">
          <span className="dot" />
          RIDES FOR WOMEN
        </span>
        <h1>Where to today?</h1>
        <p>Choose your destination and find a ride that suits you.</p>
        <span className="hero-glow" aria-hidden="true" />
      </section>

      <section className="card map-card">
        <div className="card-head">
          <span className="card-title">
            <Icon name="route" size={18} /> Route preview
          </span>
          <span className="chip">Cairo, Egypt</span>
        </div>
        <MapView pickup={pickup} drop={drop} geometry={quote?.geometry} className="map map-home" />
        <div className="route-stats">
          {quoteBusy && <span className="muted">Calculating the real route...</span>}
          {!quoteBusy && quote && (
            <>
              <span>
                <Icon name="route" size={15} /> {km(quote.distanceM)}
              </span>
              <span>
                <Icon name="clockSmall" size={15} /> {mins(quote.durationS)}
              </span>
              <span className="route-src">OSRM route on OpenStreetMap</span>
            </>
          )}
          {!quoteBusy && !quote && !quoteError && <span className="muted">Pick a pickup and a destination.</span>}
          {quoteError && <span className="error-text">{quoteError}</span>}
        </div>
      </section>

      <section className="card plan-card">
        <h2 className="card-heading">Plan your ride</h2>

        <div className="places">
          <PlaceInput label="Pickup" icon="pin" value={pickup} onChange={setPickup} placeholder="Search a street or area" />
          <PlaceInput
            label="Destination"
            icon="flag"
            value={drop}
            onChange={setDrop}
            placeholder="Where are you going?"
            tone="ink"
          />
        </div>

        {drop && (
          <button
            type="button"
            className={`save-dest ${savedDrop ? 'saved' : ''}`}
            onClick={saveDestination}
            disabled={savedDrop}
          >
            <Icon name="heart" size={16} filled={savedDrop} />
            {savedDrop ? 'In your favorites' : 'Save this destination'}
          </button>
        )}
        {savedFlash && <div className="flash">{savedFlash}</div>}

        <h3 className="card-heading">Choose your ride</h3>

        <div className="tiers">
          {!quote && !quoteBusy && (
            <p className="muted small">Prices appear once both places are set.</p>
          )}
          {quoteBusy && !quote && <div className="tier-skeleton" />}
          {quote?.tiers.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tier ${tierId === t.id ? 'selected' : ''}`}
              onClick={() => {
                setTierId(t.id);
                setShowBreakdown(true);
              }}
            >
              <CarGlyph size={40} />
              <span className="tier-text">
                <strong>{t.name}</strong>
                <em>{t.subtitle}</em>
              </span>
              <span className="tier-price">
                {egp(t.price.total)} <em>EGP</em>
              </span>
              <span className="radio" aria-hidden="true">
                {tierId === t.id && <Icon name="check" size={12} />}
              </span>
            </button>
          ))}
        </div>

        {quote && tier && (
          <div className="breakdown">
            <button type="button" className="breakdown-toggle" onClick={() => setShowBreakdown((s) => !s)}>
              How this price is calculated
              <span>{showBreakdown ? 'Hide' : 'Show'}</span>
            </button>
            {showBreakdown && (
              <table>
                <tbody>
                  <tr>
                    <td>Base fare</td>
                    <td>{egp(tier.price.base)}</td>
                  </tr>
                  <tr>
                    <td>
                      Distance <em>{tier.price.km} km</em>
                    </td>
                    <td>{egp(tier.price.distanceCharge)}</td>
                  </tr>
                  <tr>
                    <td>
                      Time <em>{tier.price.minutes} min</em>
                    </td>
                    <td>{egp(tier.price.timeCharge)}</td>
                  </tr>
                  {tier.price.minimumApplied && (
                    <tr>
                      <td>Minimum fare applied</td>
                      <td>{egp(tier.price.minFare)}</td>
                    </tr>
                  )}
                  <tr className="total">
                    <td>Total</td>
                    <td>{egp(tier.price.total)} EGP</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}

        {bookError && <div className="form-error">{bookError}</div>}

        <button className="primary" disabled={!quote || !tier || booking} onClick={() => setReviewing(true)}>
          {booking ? 'Booking...' : 'Book Ride'}
          {!booking && <Icon name="arrowRight" size={18} />}
        </button>

        <p className="fineprint">
          No payment is taken in this app, and no real driver is dispatched. Ride progress is simulated.
        </p>
      </section>

      {ride && !sheetOpen && (
        <button type="button" className="active-ride" onClick={() => setSheetOpen(true)}>
          <span className="pulse" />
          Ride in progress: {ride.statusLabel}
          <Icon name="arrowRight" size={16} />
        </button>
      )}

      {reviewing && quote && tier && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={() => setReviewing(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grab" />
            <h3>Review your ride</h3>

            <div className="review-route">
              <div className="review-stop">
                <span className="dot-magenta" />
                <div>
                  <span>Pickup</span>
                  <strong>{pickup.label}</strong>
                </div>
              </div>
              <div className="review-line" />
              <div className="review-stop">
                <span className="dot-ink" />
                <div>
                  <span>Destination</span>
                  <strong>{drop.label}</strong>
                </div>
              </div>
            </div>

            <div className="review-meta">
              <span>{km(quote.distanceM)}</span>
              <span>{mins(quote.durationS)}</span>
              <span>{tier.name}</span>
            </div>

            <div className="review-total">
              <span>Total fare</span>
              <strong>{egp(tier.price.total)} EGP</strong>
            </div>

            <div className="review-note">
              <Icon name="shield" size={16} />
              Demo booking: no payment is charged and no real driver is dispatched.
            </div>

            {bookError && <div className="form-error">{bookError}</div>}

            <div className="sheet-actions">
              <button className="ghost" onClick={() => setReviewing(false)} disabled={booking}>
                Back
              </button>
              <button className="primary" onClick={bookRide} disabled={booking}>
                {booking ? 'Booking...' : 'Confirm ride'}
              </button>
            </div>
          </div>
        </div>
      )}

      {ride && sheetOpen && (
        <RideSheet
          ride={ride}
          onClose={() => setSheetOpen(false)}
          onRideUpdate={setRide}
          onNewRide={() => {
            resetRide();
            setDrop(null);
            onSeeHistory?.();
          }}
        />
      )}
    </div>
  );
}
