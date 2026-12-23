import { useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../components/Icons.jsx';

export default function Favorites({ favorites, onChange, onPlan }) {
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  async function remove(id) {
    setBusyId(id);
    setError('');
    try {
      await api.removeFavorite(id);
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="screen">
      <section className="hero">
        <span className="eyebrow">
          <span className="dot" />
          RIDES FOR WOMEN
        </span>
        <h1>Favorites</h1>
        <p>Keep your go-to destinations one tap away.</p>
      </section>

      {error && <div className="card empty error-text">{error}</div>}

      {favorites.length === 0 ? (
        <div className="card empty">
          <span className="empty-icon">
            <Icon name="heart" size={22} />
          </span>
          <strong>No favorites yet</strong>
          <p>Pick a destination on the Home screen, then tap "Save this destination".</p>
        </div>
      ) : (
        <div className="fav-list">
          {favorites.map((fav) => (
            <div key={fav.id} className="card fav-item">
              <div className="fav-main">
                <span className="fav-icon">
                  <Icon name="heart" size={16} filled />
                </span>
                <div>
                  <strong>{fav.label}</strong>
                  <span>{fav.address}</span>
                </div>
              </div>
              <div className="fav-actions">
                <button className="ghost small" onClick={() => onPlan(fav)}>
                  Plan ride
                </button>
                <button
                  className="icon-btn"
                  onClick={() => remove(fav.id)}
                  disabled={busyId === fav.id}
                  aria-label={`Remove ${fav.label}`}
                >
                  <Icon name="x" size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
