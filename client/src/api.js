async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  me: () => request('/api/auth/me'),
  login: (email, password) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (name, email, password) =>
    request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  demoLogin: () => request('/api/auth/demo', { method: 'POST' }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  updateName: (name) => request('/api/me', { method: 'PATCH', body: JSON.stringify({ name }) }),

  favorites: () => request('/api/favorites'),
  addFavorite: (place) => request('/api/favorites', { method: 'POST', body: JSON.stringify(place) }),
  removeFavorite: (id) => request(`/api/favorites/${id}`, { method: 'DELETE' }),

  searchPlaces: (q, signal) =>
    request(`/api/places/search?q=${encodeURIComponent(q)}`, { signal }),
  quote: (from, to) => request('/api/quote', { method: 'POST', body: JSON.stringify({ from, to }) }),

  createRide: (pickup, drop, tierId) =>
    request('/api/rides', { method: 'POST', body: JSON.stringify({ pickup, drop, tierId }) }),
  rides: () => request('/api/rides'),
  ride: (id) => request(`/api/rides/${id}`),
  cancelRide: (id) => request(`/api/rides/${id}/cancel`, { method: 'POST' })
};
