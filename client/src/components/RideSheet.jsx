import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon } from './Icons.jsx';

const STEPS = [
  { id: 'requested', label: 'Ride requested' },
  { id: 'searching', label: 'Finding a driver' },
  { id: 'driver_assigned', label: 'Driver assigned' },
  { id: 'on_trip', label: 'On the trip' },
  { id: 'completed', label: 'Completed' }
];

export default function RideSheet({ ride, onClose, onRideUpdate, onNewRide }) {
  const [current, setCurrent] = useState(ride);
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCurrent(ride);
  }, [ride]);

  const finished = current.status === 'completed' || current.status === 'canceled';

  // Poll the server for the ride's live status while it is still moving.
  useEffect(() => {
    if (finished) return;
    let alive = true;
    const timer = setInterval(async () => {
      try {
        const { ride: fresh } = await api.ride(current.id);
        if (!alive) return;
        setCurrent(fresh);
        onRideUpdate?.(fresh);
      } catch {
        /* keep the last known state */
      }
    }, 2000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [current.id, finished, onRideUpdate]);

  async function cancel() {
    setCanceling(true);
    setError('');
    try {
      const { ride: fresh } = await api.cancelRide(current.id);
      setCurrent(fresh);
      onRideUpdate?.(fresh);
    } catch (err) {
      setError(err.message);
    } finally {
      setCanceling(false);
    }
  }

  const stepIndex = STEPS.findIndex((s) => s.id === current.status);

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="sheet ride-sheet">
        <div className="sheet-grab" />
        <div className="sheet-head">
          <h3>{current.statusLabel}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>

        {current.status === 'canceled' ? (
          <div className="status-note canceled">
            <Icon name="x" size={16} /> This ride was canceled.
          </div>
        ) : (
          <ol className="steps">
            {STEPS.map((step, i) => {
              const done = stepIndex > i || current.status === 'completed';
              const active = stepIndex === i;
              return (
                <li key={step.id} className={`${done ? 'done' : ''} ${active ? 'active' : ''}`}>
                  <span className="step-dot">{done ? <Icon name="check" size={11} /> : null}</span>
                  <span className="step-label">{step.label}</span>
                  {active && !finished && <span className="step-live">now</span>}
                </li>
              );
            })}
          </ol>
        )}

        {current.demoDriver && (
          <div className="driver-card">
            <span className="driver-avatar">{current.demoDriver.name.charAt(0)}</span>
            <div>
              <strong>{current.demoDriver.name}</strong>
              <span>
                {current.demoDriver.car} - {current.demoDriver.plate}
              </span>
            </div>
            <span className="driver-rating">★ {current.demoDriver.rating}</span>
          </div>
        )}
        {current.demoDriver && (
          <p className="demo-note">
            <Icon name="shield" size={14} /> Simulated demo driver. No real driver was dispatched.
          </p>
        )}

        <div className="ride-summary">
          <div className="review-stop">
            <span className="dot-magenta" />
            <div>
              <span>Pickup</span>
              <strong>{current.pickup.label}</strong>
            </div>
          </div>
          <div className="review-stop">
            <span className="dot-ink" />
            <div>
              <span>Destination</span>
              <strong>{current.drop.label}</strong>
            </div>
          </div>
          <div className="review-meta">
            <span>{(current.distanceM / 1000).toFixed(1)} km</span>
            <span>{Math.max(1, Math.round(current.durationS / 60))} min</span>
            <span>{current.tier.name}</span>
            <span className="ride-price">{current.price.toFixed(1)} EGP</span>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="sheet-actions">
          {!finished && (
            <button className="ghost danger" onClick={cancel} disabled={canceling || current.status === 'on_trip'}>
              {canceling ? 'Canceling...' : 'Cancel ride'}
            </button>
          )}
          {finished && (
            <>
              <button className="ghost" onClick={onClose}>
                Close
              </button>
              <button className="primary" onClick={onNewRide}>
                Book another ride
              </button>
            </>
          )}
          {!finished && (
            <button className="ghost" onClick={onClose}>
              Hide
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
