import { useEffect, useState } from 'react';
import { api } from '../api.js';
import MapView from '../components/MapView.jsx';
import { Icon, Logo } from '../components/Icons.jsx';

// Real coordinates, used only to draw the sign-in map preview.
const ZAMALEK = { label: 'Zamalek, Cairo', lat: 30.0606, lon: 31.2197 };
const DOWNTOWN = { label: 'Downtown Cairo', lat: 30.0459, lon: 31.2357 };

export default function Auth({ onAuthed }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [heroRoute, setHeroRoute] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .quote(ZAMALEK, DOWNTOWN)
      .then((q) => alive && setHeroRoute(q.geometry))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user } =
        mode === 'signup'
          ? await api.signup(name.trim(), email.trim(), password)
          : await api.login(email.trim(), password);
      onAuthed(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function demo() {
    setBusy(true);
    setError('');
    try {
      const { user } = await api.demoLogin();
      onAuthed(user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="app auth-app">
      <div className="auth-wrap">
        <aside className="auth-hero">
          <div className="auth-brand">
            <Logo size={44} />
            <div>
              <strong>HER</strong>
              <strong>RIDE</strong>
            </div>
          </div>
          <span className="eyebrow">
            <span className="dot" />
            RIDES FOR WOMEN
          </span>
          <h1>
            Your city.
            <br />
            <em>Your ride.</em>
          </h1>
          <p>From everyday errands to a night out, choose a ride that suits you.</p>
          <div className="auth-map">
            <MapView pickup={ZAMALEK} drop={DOWNTOWN} geometry={heroRoute} className="map map-auth" />
            <span className="auth-map-chip">
              <Icon name="pin" size={14} /> Cairo, Egypt
            </span>
          </div>
        </aside>

        <section className="auth-panel">
          <span className="badge-demo">Real accounts - stored on your server</span>
          <h2>{mode === 'signin' ? 'Welcome to Her Ride' : 'Create your account'}</h2>
          <p className="auth-sub">
            {mode === 'signin'
              ? 'Sign in to plan a ride and keep your history.'
              : 'Your account, favorites and rides are saved in the app database.'}
          </p>

          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <label className="field">
                <span>Your name</span>
                <div className="field-input">
                  <Icon name="user" size={17} />
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nourhan"
                    autoComplete="name"
                    required
                  />
                </div>
              </label>
            )}

            <label className="field">
              <span>Email address</span>
              <div className="field-input">
                <Icon name="mail" size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rider@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="field-input">
                <Icon name="shield" size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  className="icon-btn subtle"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <Icon name="eyeOff" size={16} /> : <Icon name="eye" size={16} />}
                </button>
              </div>
            </label>

            {error && <div className="form-error">{error}</div>}

            <button className="primary" type="submit" disabled={busy}>
              {busy ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
              {!busy && <Icon name="arrowRight" size={18} />}
            </button>
          </form>

          <button type="button" className="ghost wide" onClick={demo} disabled={busy}>
            Try the demo account
          </button>

          <p className="auth-switch">
            {mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError('');
              }}
            >
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}
