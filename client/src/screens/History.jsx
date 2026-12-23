import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../components/Icons.jsx';

const STATUS_LABEL = {
  requested: 'Requested',
  searching: 'Finding driver',
  driver_assigned: 'Driver assigned',
  on_trip: 'On trip',
  completed: 'Completed',
  canceled: 'Canceled'
};

function when(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function History({ onPlan }) {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      const { rides } = await api.rides();
      setRides(rides);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="screen">
      <section className="hero">
        <span className="eyebrow">
          <span className="dot" />
          RIDES FOR WOMEN
        </span>
        <h1>History</h1>
        <p>Every ride you book is saved here, in your account.</p>
      </section>

      {loading && <div className="card empty">Loading your rides...</div>}
      {error && <div className="card empty error-text">{error}</div>}

      {!loading && !error && rides.length === 0 && (
        <div className="card empty">
          <span className="empty-icon">
            <Icon name="clock" size={22} />
          </span>
          <strong>No rides yet</strong>
          <p>Book a ride and it will show up here.</p>
          <button className="primary small" onClick={onPlan}>
            Plan a ride
          </button>
        </div>
      )}

      <div className="ride-list">
        {rides.map((ride) => (
          <article key={ride.id} className="card ride-item">
            <div className="ride-item-top">
              <span className="ride-date">{when(ride.createdAt)}</span>
              <span className={`status-chip status-${ride.status}`}>{STATUS_LABEL[ride.status] || ride.status}</span>
            </div>
            <div className="ride-route">
              <span className="dot-magenta" />
              <strong>{ride.pickup.label}</strong>
              <Icon name="arrowRight" size={14} />
              <span className="dot-ink" />
              <strong>{ride.drop.label}</strong>
            </div>
            <div className="ride-item-bottom">
              <span>{ride.tier.name}</span>
              <span>
                {(ride.distanceM / 1000).toFixed(1)} km - {Math.max(1, Math.round(ride.durationS / 60))} min
              </span>
              <span className="ride-price">{ride.price.toFixed(1)} EGP</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
