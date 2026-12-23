import { useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../components/Icons.jsx';

export default function Profile({ user, onUserChange, onSignOut }) {
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { user: fresh } = await api.updateName(name.trim());
      onUserChange(fresh);
      setMessage('Profile saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="screen">
      <section className="hero">
        <span className="eyebrow">
          <span className="dot" />
          RIDES FOR WOMEN
        </span>
        <h1>Profile</h1>
        <p>Your account, saved on your own server.</p>
      </section>

      <section className="card profile-card">
        <div className="profile-head">
          <span className="avatar big">{user.name.trim().charAt(0).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
        </div>

        <form onSubmit={save} className="profile-form">
          <label className="field">
            <span>Display name</span>
            <div className="field-input">
              <Icon name="user" size={17} />
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
          </label>
          {message && <div className="form-ok">{message}</div>}
          {error && <div className="form-error">{error}</div>}
          <button className="primary small" type="submit" disabled={saving || !name.trim()}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>

        <button className="ghost wide" onClick={onSignOut}>
          <Icon name="logout" size={17} /> Sign out
        </button>
      </section>

      <section className="card truth-card">
        <h3>What is real in this app</h3>
        <ul className="truth-list real">
          <li>
            <Icon name="check" size={14} /> Accounts, passwords (hashed), sessions
          </li>
          <li>
            <Icon name="check" size={14} /> Map tiles, address search, routes, distance and duration
          </li>
          <li>
            <Icon name="check" size={14} /> Prices calculated from the real distance and time
          </li>
          <li>
            <Icon name="check" size={14} /> Rides, favorites and profile saved in the database
          </li>
        </ul>
        <h3>What is simulated</h3>
        <ul className="truth-list fake">
          <li>
            <Icon name="x" size={14} /> The driver and the ride progress
          </li>
          <li>
            <Icon name="x" size={14} /> Payment, live driver tracking, safety features
          </li>
        </ul>
      </section>
    </div>
  );
}
