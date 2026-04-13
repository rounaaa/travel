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
    remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  },
  activities: {
    list: () => request('/activities'),
    remove: (id) => request(`/activities/${id}`, { method: 'DELETE' }),
  },
  accommodations: {
    list: () => request('/accommodation'),
    remove: (id) => request(`/accommodation/${id}`, { method: 'DELETE' }),
  },
  feedback: {
    list: () => request('/feedback'),
    remove: (id) => request(`/feedback/${id}`, { method: 'DELETE' }),
  },
  reservations: {
    list: () => request('/reservations/'),
  },
};
