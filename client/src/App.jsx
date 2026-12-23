import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Auth from './screens/Auth.jsx';
import Home from './screens/Home.jsx';
import History from './screens/History.jsx';
import Favorites from './screens/Favorites.jsx';
import Profile from './screens/Profile.jsx';
import { Icon, Logo } from './components/Icons.jsx';

const TABS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'history', label: 'History', icon: 'clock' },
  { id: 'favorites', label: 'Favorites', icon: 'heart' },
  { id: 'profile', label: 'Profile', icon: 'user' }
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('home');
  const [favorites, setFavorites] = useState([]);
  const [seed, setSeed] = useState(null);

  const loadFavorites = useCallback(async () => {
    try {
      const { favorites } = await api.favorites();
      setFavorites(favorites);
    } catch {
      setFavorites([]);
    }
  }, []);

  useEffect(() => {
    api
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (user) loadFavorites();
  }, [user, loadFavorites]);

  function handleAuthed(nextUser) {
    setUser(nextUser);
    setTab('home');
  }

  async function signOut() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setFavorites([]);
      setSeed(null);
      setTab('home');
    }
  }

  function planFromFavorite(place) {
    setSeed({ ...place, nonce: Date.now() });
    setTab('home');
  }

  if (booting) {
    return (
      <div className="app booting">
        <div className="boot-mark">
          <img className="brand-lockup" src="/brand-lockup.png" alt="Her Ride" style={{ height: 34 }} />
        </div>
      </div>
    );
  }

  if (!user) return <Auth onAuthed={handleAuthed} />;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-lockup" src="/brand-lockup.png" alt="Her Ride" />
          <span className="brand-sub">Rides for women</span>
        </div>
        <div className="topbar-right">
          <span className="badge-demo">Demo</span>
          <span className="avatar" title={user.name}>
            {user.name.trim().charAt(0).toUpperCase()}
          </span>
        </div>
      </header>

      <main className="app-main">
        {tab === 'home' && (
          <Home
            user={user}
            favorites={favorites}
            onFavoritesChange={loadFavorites}
            seed={seed}
            onSeedUsed={() => setSeed(null)}
            onSeeHistory={() => setTab('history')}
          />
        )}
        {tab === 'history' && <History onPlan={() => setTab('home')} />}
        {tab === 'favorites' && (
          <Favorites favorites={favorites} onChange={loadFavorites} onPlan={planFromFavorite} />
        )}
        {tab === 'profile' && (
          <Profile user={user} onUserChange={setUser} onSignOut={signOut} />
        )}
      </main>

      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id}
          >
            <Icon name={t.icon} size={21} filled={t.id === 'favorites' && tab === 'favorites'} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
