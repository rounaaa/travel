import { useEffect, useMemo, useState } from 'react';
import { api } from './lib/api';

const sections = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'users', label: 'Users' },
  { id: 'accommodations', label: 'Hébergements' },
  { id: 'activities', label: 'Activités' },
  { id: 'reservations', label: 'Réservations' },
  { id: 'feedback', label: 'Feedbacks' },
];

function Card({ title, value, detail }) {
  return (
    <article className="metric-card">
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function App() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [accommodations, setAccommodations] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const counts = useMemo(
    () => ({
      users: users.length,
      activities: activities.length,
      accommodations: accommodations.length,
      reservations: reservations.length,
      feedbacks: feedbacks.length,
    }),
    [activities.length, accommodations.length, feedbacks.length, reservations.length, users.length],
  );

  async function loadDashboard() {
    setLoading(true);
    setError('');

    const results = await Promise.allSettled([
      api.admin.stats(),
      api.users.list(),
      api.activities.list(),
      api.accommodations.list(),
      api.reservations.list(),
      api.feedback.list(),
    ]);

    const [statsResult, usersResult, activitiesResult, accommodationsResult, reservationsResult, feedbackResult] = results;

    if (statsResult.status === 'fulfilled') {
      setStats(statsResult.value);
    }
    if (usersResult.status === 'fulfilled') {
      setUsers(usersResult.value);
    }
    if (activitiesResult.status === 'fulfilled') {
      setActivities(activitiesResult.value);
    }
    if (accommodationsResult.status === 'fulfilled') {
      setAccommodations(accommodationsResult.value);
    }
    if (reservationsResult.status === 'fulfilled') {
      setReservations(reservationsResult.value);
    }
    if (feedbackResult.status === 'fulfilled') {
      setFeedbacks(feedbackResult.value);
    }

    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length > 0) {
      setError('Certaines API ne répondent pas encore. Vérifie le gateway 8083 et les services backend.');
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDashboard().catch((dashboardError) => {
      setError(dashboardError.message || 'Impossible de charger le dashboard admin.');
      setLoading(false);
    });
  }, []);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">TravelBuddy</p>
          <h1>Admin Panel</h1>
          <p className="muted">Back-office séparé pour gérer les services du voyage.</p>
        </div>
        <nav className="menu">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={activeSection === section.id ? 'menu-item menu-item--active' : 'menu-item'}
              onClick={() => setActiveSection(section.id)}
            >
              {section.label}
            </button>
          ))}
        </nav>
        <button type="button" className="refresh-btn" onClick={loadDashboard}>
          {loading ? 'Chargement...' : 'Rafraîchir'}
        </button>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Back-office</p>
            <h2>Dashboard Admin</h2>
            <p className="muted">Statistiques globales, supervision des utilisateurs et des contenus métiers.</p>
          </div>
        </header>

        {error && <div className="notice notice--error">{error}</div>}

        {activeSection === 'dashboard' && (
          <section className="grid metrics-grid">
            <Card title="Utilisateurs" value={stats?.totalUsers ?? counts.users} detail="Service user" />
            <Card title="Activités" value={stats?.totalActivities ?? counts.activities} detail="Service activity" />
            <Card title="Hébergements" value={stats?.totalAccommodations ?? counts.accommodations} detail="Service accommodation" />
            <Card title="Réservations" value={stats?.totalReservations ?? counts.reservations} detail="Service reservation" />
            <Card title="Feedbacks" value={stats?.totalFeedback ?? counts.feedbacks} detail="Service feedback" />
          </section>
        )}

        {activeSection === 'users' && (
          <section className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">/users</p>
                <h3>Utilisateurs</h3>
              </div>
              <span>{users.length} éléments</span>
            </div>
            <div className="list">
              {users.map((user) => (
                <article key={user.id} className="list-item">
                  <div>
                    <strong>{user.username}</strong>
                    <p>{user.email}</p>
                    <small>{user.role || 'USER'}</small>
                  </div>
                </article>
              ))}
              {users.length === 0 && <p className="empty-state">Aucun utilisateur chargé.</p>}
            </div>
          </section>
        )}

        {activeSection === 'accommodations' && (
          <section className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">/hebergements</p>
                <h3>Hébergements</h3>
              </div>
              <span>{accommodations.length} éléments</span>
            </div>
            <div className="list">
              {accommodations.map((item) => (
                <article key={item.id} className="list-item">
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.location}</p>
                    <small>{item.type || 'Type inconnu'}</small>
                  </div>
                </article>
              ))}
              {accommodations.length === 0 && <p className="empty-state">Aucun hébergement chargé.</p>}
            </div>
          </section>
        )}

        {activeSection === 'activities' && (
          <section className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">/activities</p>
                <h3>Activités</h3>
              </div>
              <span>{activities.length} éléments</span>
            </div>
            <div className="list">
              {activities.map((item) => (
                <article key={item.id} className="list-item">
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.description || 'Aucune description.'}</p>
                  </div>
                </article>
              ))}
              {activities.length === 0 && <p className="empty-state">Aucune activité chargée.</p>}
            </div>
          </section>
        )}

        {activeSection === 'reservations' && (
          <section className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">/reservations</p>
                <h3>Réservations</h3>
              </div>
              <span>{reservations.length} éléments</span>
            </div>
            <div className="list">
              {reservations.map((item) => (
                <article key={item.id} className="list-item">
                  <div>
                    <strong>{item.reservation_number}</strong>
                    <p>{item.reservation_type} · {item.status}</p>
                    <small>Prix total: {item.total_price}</small>
                  </div>
                </article>
              ))}
              {reservations.length === 0 && <p className="empty-state">Aucune réservation chargée.</p>}
            </div>
          </section>
        )}

        {activeSection === 'feedback' && (
          <section className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">/feedback</p>
                <h3>Feedbacks</h3>
              </div>
              <span>{feedbacks.length} éléments</span>
            </div>
            <div className="list">
              {feedbacks.map((item) => (
                <article key={item.id} className="list-item">
                  <div>
                    <strong>Trip #{item.tripId}</strong>
                    <p>{item.comment || 'Aucun commentaire.'}</p>
                    <small>Note: {item.rating ?? 'N/A'}</small>
                  </div>
                </article>
              ))}
              {feedbacks.length === 0 && <p className="empty-state">Aucun feedback chargé.</p>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
