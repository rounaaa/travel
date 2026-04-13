const API_ROOT = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_ROOT}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

export const api = {
  admin: {
    stats: () => request('/admin/stats'),
  },
  users: {
    list: () => request('/users'),
    create: (payload) => request('/users', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
    login: (payload) => request('/users/login', { method: 'POST', body: JSON.stringify(payload) }),
  },
  activities: {
    list: () => request('/activities'),
    create: (payload) => request('/activities', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/activities/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/activities/${id}`, { method: 'DELETE' }),
  },
  accommodations: {
    list: () => request('/accommodation'),
    create: (payload) => request('/accommodation', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/accommodation/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/accommodation/${id}`, { method: 'DELETE' }),
    byLocation: (location) => request(`/accommodation/location/${encodeURIComponent(location)}`),
  },
  feedback: {
    list: () => request('/feedback'),
    create: (payload) => request('/feedback', { method: 'POST', body: JSON.stringify(payload) }),
    byTrip: (tripId) => request(`/feedback/trip/${tripId}`),
    welcome: () => request('/feedback/welcome'),
  },
  reservations: {
    list: () => request('/reservations/'),
    create: (payload) => request('/reservations/create/', { method: 'POST', body: JSON.stringify(payload) }),
  },
};
