import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './lib/api';

const SESSION_KEY = 'trabelbuddy_session';

const tabs = [
  { id: 'overview', label: 'Accueil', path: '/' },
  { id: 'users', label: 'Utilisateurs', path: '/users' },
  { id: 'activities', label: 'Activités', path: '/activities' },
  { id: 'accommodations', label: 'Hébergements', path: '/hebergements' },
  { id: 'reservations', label: 'Mes réservations', path: '/my-reservations' },
  { id: 'profile', label: 'Mon profil', path: '/profile' },
  { id: 'admin', label: 'Admin', path: '/admin' },
  { id: 'feedback', label: 'Feedback', path: '/feedback' },
];

const initialForms = {
  user: {
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
    dateOfBirth: '',
    nationality: '',
    role: 'USER',
  },
  login: {
    username: '',
    password: '',
  },
  activity: {
    name: '',
    description: '',
  },
  accommodation: {
    name: '',
    type: '',
    location: '',
    pricePerNight: '',
    rating: '',
    description: '',
    amenities: '',
  },
  reservation: {
    reservation_type: 'HOST',
    user_id: '',
    user_email: '',
    user_name: '',
    host_id: '',
    host_name: '',
    check_in: '',
    check_out: '',
    number_of_guests: '1',
    nights: '',
    price_per_night: '',
    activity_id: '',
    activity_name: '',
    activity_date: '',
    participants: '1',
    items: '',
    total_price: '',
    status: 'PENDING',
  },
  feedback: {
    tripId: '',
    userId: '',
    rating: '',
    comment: '',
  },
};

const initialData = {
  users: [],
  activities: [],
  accommodations: [],
  reservations: [],
  feedback: [],
};

const destinationHighlights = [
  {
    name: 'Sidi Bou Said',
    tag: 'Cote & art',
    blurb: 'Ambiance mediterraneenne, ruelles blanches et vues mer.',
  },
  {
    name: 'Sahara Douz',
    tag: 'Aventure',
    blurb: 'Nuits etoilees, bivouac et excursions en 4x4.',
  },
  {
    name: 'Djerba',
    tag: 'Relax',
    blurb: 'Plages calmes, sejours famille et experiences locales.',
  },
];

function formatDate(value) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('fr-FR');
}

function toNumberOrNull(value) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function toIsoDateOrNull(value) {
  return value ? value : null;
}

function toAmenities(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toCsvItems(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getTabFromPath(pathname) {
  if (pathname === '/' || pathname === '') {
    return 'overview';
  }

  if (pathname.startsWith('/hebergements/')) {
    return 'accommodation-detail';
  }

  if (pathname.startsWith('/activities/')) {
    return 'activity-detail';
  }

  if (pathname === '/hebergements') {
    return 'accommodations';
  }

  if (pathname === '/my-reservations') {
    return 'reservations';
  }

  if (pathname === '/profile') {
    return 'profile';
  }

  if (pathname === '/admin') {
    return 'admin';
  }

  if (pathname === '/feedback') {
    return 'feedback';
  }

  if (pathname === '/activities') {
    return 'activities';
  }

  if (pathname === '/users') {
    return 'users';
  }

  return 'overview';
}

function SectionShell({ title, description, actions, children }) {
  return (
    <section className="panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">TrabelBuddy</p>
          <h2>{title}</h2>
          <p className="muted">{description}</p>
        </div>
        <div className="panel__actions">{actions}</div>
      </div>
      {children}
    </section>
  );
}

function StatCard({ label, value, detail }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(initialData);
  const [forms, setForms] = useState(initialForms);
  const [authMode, setAuthMode] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionUser, setSessionUser] = useState('');
  const [editIds, setEditIds] = useState({
    user: null,
    activity: null,
    accommodation: null,
  });
  const [searchLocation, setSearchLocation] = useState('');
  const [searchTripId, setSearchTripId] = useState('');
  const [loginToken, setLoginToken] = useState('');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const counts = useMemo(
    () => ({
      users: data.users.length,
      activities: data.activities.length,
      accommodations: data.accommodations.length,
      reservations: data.reservations.length,
      feedback: data.feedback.length,
    }),
    [data],
  );

  const currentUser = useMemo(
    () => data.users.find((user) => user.username === sessionUser) || null,
    [data.users, sessionUser],
  );

  const isAdmin = currentUser?.role === 'ADMIN';

  const selectedAccommodation = useMemo(
    () => data.accommodations.find((accommodation) => String(accommodation.id) === String(location.pathname.split('/').pop())) || null,
    [data.accommodations, location.pathname],
  );

  const selectedActivity = useMemo(
    () => data.activities.find((activity) => String(activity.id) === String(location.pathname.split('/').pop())) || null,
    [data.activities, location.pathname],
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
      api.feedback.welcome(),
    ]);

    const [adminResult, usersResult, activitiesResult, accommodationsResult, reservationsResult, feedbackResult, welcomeResult] = results;

    if (adminResult.status === 'fulfilled') {
      setAdminStats(adminResult.value);
    }

    if (usersResult.status === 'fulfilled') {
      setData((current) => ({ ...current, users: usersResult.value }));
    }

    if (activitiesResult.status === 'fulfilled') {
      setData((current) => ({ ...current, activities: activitiesResult.value }));
    }

    if (accommodationsResult.status === 'fulfilled') {
      setData((current) => ({ ...current, accommodations: accommodationsResult.value }));
    }

    if (reservationsResult.status === 'fulfilled') {
      setData((current) => ({ ...current, reservations: reservationsResult.value }));
    }

    if (feedbackResult.status === 'fulfilled') {
      setData((current) => ({ ...current, feedback: feedbackResult.value }));
    }

    if (welcomeResult.status === 'fulfilled') {
      setWelcomeMessage(welcomeResult.value);
    }

    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length > 0) {
      setError('Certaines API ne répondent pas encore. Vérifie que le gateway 8083 et les services backend sont lancés.');
    }

    setLoading(false);
  }

  useEffect(() => {
    const persistedSession = localStorage.getItem(SESSION_KEY);
    if (!persistedSession) {
      return;
    }

    try {
      const parsed = JSON.parse(persistedSession);
      if (parsed?.token) {
        setLoginToken(parsed.token);
        setSessionUser(parsed.username || 'voyageur');
        setIsAuthenticated(true);
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    loadDashboard().catch((loadError) => {
      setError(loadError.message || 'Impossible de charger les données.');
      setLoading(false);
    });
  }, [isAuthenticated]);

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    setForms((current) => {
      const nextReservation = { ...current.reservation };

      if (!nextReservation.user_id && currentUser.id) {
        nextReservation.user_id = String(currentUser.id);
      }

      if (!nextReservation.user_email && currentUser.email) {
        nextReservation.user_email = currentUser.email;
      }

      if (!nextReservation.user_name) {
        const fullName = [currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ').trim();
        nextReservation.user_name = fullName || currentUser.username || sessionUser || 'voyageur';
      }

      return {
        ...current,
        reservation: nextReservation,
      };
    });
  }, [currentUser, sessionUser]);

  function updateForm(section, key, value) {
    setForms((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [key]: value,
      },
    }));
  }

  function resetForm(section) {
    setForms((current) => ({
      ...current,
      [section]: initialForms[section],
    }));
    setEditIds((current) => ({ ...current, [section]: null }));
  }

  function selectUser(user) {
    setForms((current) => ({
      ...current,
      user: {
        username: user.username || '',
        email: user.email || '',
        password: user.password || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phoneNumber: user.phoneNumber || '',
        dateOfBirth: user.dateOfBirth || '',
        nationality: user.nationality || '',
        role: user.role || 'USER',
      },
    }));
    setEditIds((current) => ({ ...current, user: user.id }));
  }

  function selectActivity(activity) {
    setForms((current) => ({
      ...current,
      activity: {
        name: activity.name || '',
        description: activity.description || '',
      },
    }));
    setEditIds((current) => ({ ...current, activity: activity.id }));
  }

  function selectAccommodation(accommodation) {
    setForms((current) => ({
      ...current,
      accommodation: {
        name: accommodation.name || '',
        type: accommodation.type || '',
        location: accommodation.location || '',
        pricePerNight: accommodation.pricePerNight ?? '',
        rating: accommodation.rating ?? '',
        description: accommodation.description || '',
        amenities: Array.isArray(accommodation.amenities) ? accommodation.amenities.join(', ') : '',
      },
    }));
    setEditIds((current) => ({ ...current, accommodation: accommodation.id }));
  }

  async function saveReservation(event) {
    event.preventDefault();
    setSaving('reservation');
    setError('');

    try {
      const payload = {
        reservation_type: forms.reservation.reservation_type,
        user_id: toNumberOrNull(forms.reservation.user_id) ?? currentUser?.id ?? 1,
        user_email: forms.reservation.user_email || '',
        user_name: forms.reservation.user_name || '',
        host_id: toNumberOrNull(forms.reservation.host_id),
        host_name: forms.reservation.host_name || '',
        check_in: toIsoDateOrNull(forms.reservation.check_in),
        check_out: toIsoDateOrNull(forms.reservation.check_out),
        number_of_guests: toNumberOrNull(forms.reservation.number_of_guests) ?? 1,
        nights: toNumberOrNull(forms.reservation.nights) ?? 0,
        price_per_night: toNumberOrNull(forms.reservation.price_per_night),
        activity_id: toNumberOrNull(forms.reservation.activity_id),
        activity_name: forms.reservation.activity_name || '',
        activity_date: forms.reservation.activity_date ? new Date(forms.reservation.activity_date).toISOString() : null,
        participants: toNumberOrNull(forms.reservation.participants) ?? 1,
        items: toCsvItems(forms.reservation.items),
        total_price: String(toNumberOrNull(forms.reservation.total_price) ?? 0),
        status: forms.reservation.status || 'PENDING',
      };

      await api.reservations.create(payload);
      setForms((current) => ({
        ...current,
        reservation: initialForms.reservation,
      }));
      await loadDashboard();
      setInfo('Réservation créée avec succès.');
    } catch (saveError) {
      setError(saveError.message || 'Impossible d enregistrer la réservation.');
    } finally {
      setSaving(null);
    }
  }

  async function saveUser(event) {
    event.preventDefault();
    setSaving('user');
    setError('');

    const payload = {
      ...forms.user,
      dateOfBirth: toIsoDateOrNull(forms.user.dateOfBirth),
    };

    try {
      if (editIds.user) {
        await api.users.update(editIds.user, payload);
      } else {
        await api.users.create(payload);
      }
      resetForm('user');
      await loadDashboard();
      setInfo('Utilisateur enregistré avec succès.');
    } catch (saveError) {
      setError(saveError.message || 'Impossible d enregistrer l utilisateur.');
    } finally {
      setSaving(null);
    }
  }

  async function saveActivity(event) {
    event.preventDefault();
    setSaving('activity');
    setError('');

    try {
      const payload = {
        name: forms.activity.name,
        description: forms.activity.description,
      };

      if (editIds.activity) {
        await api.activities.update(editIds.activity, payload);
      } else {
        await api.activities.create(payload);
      }
      resetForm('activity');
      await loadDashboard();
      setInfo('Activité enregistrée avec succès.');
    } catch (saveError) {
      setError(saveError.message || 'Impossible d enregistrer l activité.');
    } finally {
      setSaving(null);
    }
  }

  async function saveAccommodation(event) {
    event.preventDefault();
    setSaving('accommodation');
    setError('');

    try {
      const payload = {
        name: forms.accommodation.name,
        type: forms.accommodation.type,
        location: forms.accommodation.location,
        pricePerNight: toNumberOrNull(forms.accommodation.pricePerNight),
        rating: toNumberOrNull(forms.accommodation.rating),
        description: forms.accommodation.description,
        amenities: toAmenities(forms.accommodation.amenities),
      };

      if (editIds.accommodation) {
        await api.accommodations.update(editIds.accommodation, payload);
      } else {
        await api.accommodations.create(payload);
      }
      resetForm('accommodation');
      await loadDashboard();
      setInfo('Hébergement enregistré avec succès.');
    } catch (saveError) {
      setError(saveError.message || 'Impossible d enregistrer l hébergement.');
    } finally {
      setSaving(null);
    }
  }

  async function saveFeedback(event) {
    event.preventDefault();
    setSaving('feedback');
    setError('');

    try {
      const payload = {
        tripId: toNumberOrNull(forms.feedback.tripId),
        userId: toNumberOrNull(forms.feedback.userId),
        rating: toNumberOrNull(forms.feedback.rating),
        comment: forms.feedback.comment,
      };

      await api.feedback.create(payload);
      resetForm('feedback');
      await loadDashboard();
      setInfo('Feedback ajouté avec succès.');
    } catch (saveError) {
      setError(saveError.message || 'Impossible d enregistrer le feedback.');
    } finally {
      setSaving(null);
    }
  }

  async function loginUser(event) {
    event.preventDefault();
    setSaving('login');
    setError('');

    try {
      const token = await api.users.login(forms.login);
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          token,
          username: forms.login.username,
        }),
      );
      setLoginToken(token);
      setSessionUser(forms.login.username || 'voyageur');
      setIsAuthenticated(true);
      navigate('/');
      setInfo('Connexion réussie.');
    } catch (loginError) {
      setError(loginError.message || 'Connexion impossible.');
    } finally {
      setSaving(null);
    }
  }

  async function registerUser(event) {
    event.preventDefault();
    setSaving('register');
    setError('');

    try {
      const payload = {
        username: forms.user.username,
        email: forms.user.email,
        password: forms.user.password,
        firstName: forms.user.firstName,
        lastName: forms.user.lastName,
        phoneNumber: forms.user.phoneNumber,
        dateOfBirth: toIsoDateOrNull(forms.user.dateOfBirth),
        nationality: forms.user.nationality,
        role: forms.user.role || 'USER',
      };

      await api.users.create(payload);
      setForms((current) => ({
        ...current,
        login: {
          username: payload.username,
          password: payload.password,
        },
      }));
      setAuthMode('login');
      setInfo('Compte cree avec succes. Connecte-toi maintenant.');
    } catch (registerError) {
      setError(registerError.message || 'Creation de compte impossible.');
    } finally {
      setSaving(null);
    }
  }

  function logoutUser() {
    localStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
    setSessionUser('');
    setLoginToken('');
    setData(initialData);
    navigate('/');
    setInfo('Session fermée.');
    setError('');
  }

  async function deleteUser(id) {
    if (!window.confirm('Supprimer cet utilisateur ?')) {
      return;
    }

    try {
      await api.users.remove(id);
      await loadDashboard();
      setInfo('Utilisateur supprimé.');
    } catch (deleteError) {
      setError(deleteError.message || 'Suppression impossible.');
    }
  }

  async function deleteActivity(id) {
    if (!window.confirm('Supprimer cette activité ?')) {
      return;
    }

    try {
      await api.activities.remove(id);
      await loadDashboard();
      setInfo('Activité supprimée.');
    } catch (deleteError) {
      setError(deleteError.message || 'Suppression impossible.');
    }
  }

  function openFeedbackForActivity(activity) {
    setForms((current) => ({
      ...current,
      feedback: {
        ...current.feedback,
        tripId: activity?.id ? String(activity.id) : '',
        userId: currentUser?.id ? String(currentUser.id) : current.feedback.userId,
        comment: activity?.name
          ? `Feedback pour l'activité: ${activity.name}`
          : current.feedback.comment,
      },
    }));
    navigate('/feedback');
    setInfo('Formulaire feedback prérempli pour cette activité.');
  }

  function openFeedbackForReservation(reservation) {
    setForms((current) => ({
      ...current,
      feedback: {
        ...current.feedback,
        tripId: reservation?.id ? String(reservation.id) : current.feedback.tripId,
        userId: reservation?.user_id ? String(reservation.user_id) : current.feedback.userId,
        comment: reservation?.reservation_number
          ? `Avis pour la réservation ${reservation.reservation_number}`
          : current.feedback.comment,
      },
    }));
    navigate('/feedback');
    setInfo('Formulaire feedback prérempli pour cette réservation.');
  }

  function prefillReservationFromAccommodation(accommodation) {
    setForms((current) => ({
      ...current,
      reservation: {
        ...current.reservation,
        reservation_type: 'HOST',
        host_id: accommodation?.id ? String(accommodation.id) : current.reservation.host_id,
        host_name: accommodation?.name || current.reservation.host_name,
        user_id: currentUser?.id ? String(currentUser.id) : current.reservation.user_id,
        user_email: currentUser?.email || current.reservation.user_email,
        user_name:
          [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ').trim() ||
          currentUser?.username ||
          current.reservation.user_name,
      },
    }));
    navigate('/my-reservations');
    setInfo('Réservation préparée à partir de l’hébergement sélectionné.');
  }

  function prefillReservationFromActivity(activity) {
    const todayIso = new Date().toISOString().slice(0, 16);
    setForms((current) => ({
      ...current,
      reservation: {
        ...current.reservation,
        reservation_type: 'ACTIVITY',
        activity_id: activity?.id ? String(activity.id) : current.reservation.activity_id,
        activity_name: activity?.name || current.reservation.activity_name,
        activity_date: todayIso,
        status: 'PENDING',
        price_per_night: '0',
        total_price: '0',
        user_id: currentUser?.id ? String(currentUser.id) : current.reservation.user_id,
        user_email: currentUser?.email || current.reservation.user_email,
        user_name:
          [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ').trim() ||
          currentUser?.username ||
          current.reservation.user_name,
      },
    }));
    navigate('/my-reservations');
    setInfo('Réservation préparée à partir de l’activité sélectionnée.');
  }

  async function deleteAccommodation(id) {
    if (!window.confirm('Supprimer cet hébergement ?')) {
      return;
    }

    try {
      await api.accommodations.remove(id);
      await loadDashboard();
      setInfo('Hébergement supprimé.');
    } catch (deleteError) {
      setError(deleteError.message || 'Suppression impossible.');
    }
  }

  async function searchByLocation() {
    if (!searchLocation.trim()) {
      await loadDashboard();
      return;
    }

    try {
      const result = await api.accommodations.byLocation(searchLocation.trim());
      setData((current) => ({ ...current, accommodations: result }));
      setInfo(`Résultats filtrés pour ${searchLocation.trim()}.`);
    } catch (searchError) {
      setError(searchError.message || 'Recherche impossible.');
    }
  }

  async function searchFeedbackByTrip() {
    if (!searchTripId.trim()) {
      await loadDashboard();
      return;
    }

    try {
      const result = await api.feedback.byTrip(searchTripId.trim());
      setData((current) => ({ ...current, feedback: result }));
      setInfo(`Feedback filtré pour le trip ${searchTripId.trim()}.`);
    } catch (searchError) {
      setError(searchError.message || 'Recherche impossible.');
    }
  }

  const accommodationDetailContent = selectedAccommodation ? (
    <SectionShell
      title={selectedAccommodation.name || 'Détail hébergement'}
      description="Photos, description, calendrier, réservation et avis pour préparer le séjour."
      actions={(
        <div className="inline-actions">
          <button type="button" className="button button--ghost" onClick={() => prefillReservationFromAccommodation(selectedAccommodation)}>
            Réserver
          </button>
          <button type="button" className="button button--ghost" onClick={() => navigate('/hebergements')}>
            Retour liste
          </button>
        </div>
      )}
    >
      <div className="split-layout">
        <article className="panel panel--soft">
          <p className="eyebrow">/hebergements/:id</p>
          <h3>{selectedAccommodation.name}</h3>
          <p>{selectedAccommodation.description || 'Aucune description fournie.'}</p>
          <div className="chips">
            <span className="chip">{selectedAccommodation.type || 'Type non défini'}</span>
            <span className="chip">{selectedAccommodation.location || 'Localisation inconnue'}</span>
            <span className="chip">Note {selectedAccommodation.rating ?? 'N/A'}</span>
          </div>
          <div className="mini-grid">
            <div className="mini-card"><span>Prix/nuit</span><strong>{selectedAccommodation.pricePerNight ?? 'N/A'}</strong></div>
            <div className="mini-card"><span>Calendrier</span><strong>Disponible selon saison</strong></div>
            <div className="mini-card"><span>Avis</span><strong>Connecté au service feedback</strong></div>
          </div>
        </article>
        <article className="panel panel--soft">
          <p className="eyebrow">Actions</p>
          <h3>Réservation guidée</h3>
          <p>Le bouton réutilise le voyageur connecté et prépare le formulaire de réservation.</p>
          <button type="button" className="button button--primary" onClick={() => prefillReservationFromAccommodation(selectedAccommodation)}>
            Réserver maintenant
          </button>
        </article>
      </div>
    </SectionShell>
  ) : (
    <SectionShell
      title="Hébergement introuvable"
      description="L’identifiant demandé ne correspond à aucun hébergement chargé."
      actions={<button type="button" className="button button--ghost" onClick={() => navigate('/hebergements')}>Retour liste</button>}
    >
      <p className="empty-state">Aucun hébergement disponible pour cette URL.</p>
    </SectionShell>
  );

  const activityDetailContent = selectedActivity ? (
    <SectionShell
      title={selectedActivity.name || 'Détail activité'}
      description="Description, durée, prix, réservation et feedback autour de l’activité."
      actions={(
        <div className="inline-actions">
          <button type="button" className="button button--ghost" onClick={() => prefillReservationFromActivity(selectedActivity)}>
            Réserver
          </button>
          <button type="button" className="button button--ghost" onClick={() => openFeedbackForActivity(selectedActivity)}>
            Laisser un avis
          </button>
          <button type="button" className="button button--ghost" onClick={() => navigate('/activities')}>
            Retour liste
          </button>
        </div>
      )}
    >
      <div className="split-layout">
        <article className="panel panel--soft">
          <p className="eyebrow">/activities/:id</p>
          <h3>{selectedActivity.name}</h3>
          <p>{selectedActivity.description || 'Aucune description fournie.'}</p>
          <div className="mini-grid">
            <div className="mini-card"><span>Durée</span><strong>Selon activité</strong></div>
            <div className="mini-card"><span>Prix</span><strong>Selon package</strong></div>
            <div className="mini-card"><span>Réservation</span><strong>En un clic</strong></div>
          </div>
        </article>
        <article className="panel panel--soft">
          <p className="eyebrow">Actions</p>
          <h3>Réserver ou commenter</h3>
          <p>Le bouton de réservation prépare le formulaire avec ton profil connecté.</p>
          <button type="button" className="button button--primary" onClick={() => prefillReservationFromActivity(selectedActivity)}>
            Réserver maintenant
          </button>
        </article>
      </div>
    </SectionShell>
  ) : (
    <SectionShell
      title="Activité introuvable"
      description="L’identifiant demandé ne correspond à aucune activité chargée."
      actions={<button type="button" className="button button--ghost" onClick={() => navigate('/activities')}>Retour liste</button>}
    >
      <p className="empty-state">Aucune activité disponible pour cette URL.</p>
    </SectionShell>
  );

  const reservationsPage = (
    <SectionShell
      title="Mes Réservations"
      description="Liste des réservations en cours et passées avec actions adaptées au voyageur connecté."
      actions={(
        <button type="button" className="button button--ghost" onClick={() => resetForm('reservation')}>
          Réinitialiser
        </button>
      )}
    >
      <div className="split-layout">
        <form className="form form--card" onSubmit={saveReservation}>
          <div className="form__header">
            <h3>Nouvelle réservation</h3>
            <p>Le voyageur connecté est repris automatiquement; tu complètes seulement les champs métier.</p>
          </div>
          <div className="notice notice--soft">
            <strong>Voyageur connecté:</strong> {forms.reservation.user_name || sessionUser || 'voyageur'}
            <br />
            <small>
              {forms.reservation.user_email || currentUser?.email || 'Email auto'}
              {currentUser?.id ? ` · ID ${currentUser.id}` : ''}
            </small>
          </div>
          <div className="grid-form">
            <label>Type
              <select value={forms.reservation.reservation_type} onChange={(event) => updateForm('reservation', 'reservation_type', event.target.value)}>
                <option value="HOST">Hébergement</option>
                <option value="ACTIVITY">Activité</option>
                <option value="COMBO">Combiné</option>
              </select>
            </label>
            {forms.reservation.reservation_type !== 'HOST' && forms.reservation.reservation_type !== 'ACTIVITY' && (
              <label className="grid-span-2">Reference réservation<input value={forms.reservation.items} onChange={(event) => updateForm('reservation', 'items', event.target.value)} placeholder="Hotel, Breakfast, Transfer" /></label>
            )}
            <label>Check-in<input type="date" value={forms.reservation.check_in} onChange={(event) => updateForm('reservation', 'check_in', event.target.value)} /></label>
            <label>Check-out<input type="date" value={forms.reservation.check_out} onChange={(event) => updateForm('reservation', 'check_out', event.target.value)} /></label>
            <label>Number of guests<input type="number" min="1" value={forms.reservation.number_of_guests} onChange={(event) => updateForm('reservation', 'number_of_guests', event.target.value)} /></label>
            <label>Nights<input type="number" min="0" value={forms.reservation.nights} onChange={(event) => updateForm('reservation', 'nights', event.target.value)} /></label>
            <label>Price per night<input type="number" step="0.01" value={forms.reservation.price_per_night} onChange={(event) => updateForm('reservation', 'price_per_night', event.target.value)} /></label>
            {(forms.reservation.reservation_type === 'HOST' || forms.reservation.reservation_type === 'COMBO') && (
              <>
                <label>Host ID<input type="number" value={forms.reservation.host_id} readOnly /></label>
                <label>Host name<input value={forms.reservation.host_name} readOnly /></label>
              </>
            )}
            {(forms.reservation.reservation_type === 'ACTIVITY' || forms.reservation.reservation_type === 'COMBO') && (
              <>
                <label>Activity ID<input type="number" value={forms.reservation.activity_id} readOnly /></label>
                <label>Activity name<input value={forms.reservation.activity_name} readOnly /></label>
                <label>Activity date<input type="datetime-local" value={forms.reservation.activity_date} onChange={(event) => updateForm('reservation', 'activity_date', event.target.value)} /></label>
                <label>Participants<input type="number" min="1" value={forms.reservation.participants} onChange={(event) => updateForm('reservation', 'participants', event.target.value)} /></label>
              </>
            )}
            <label>Total price<input type="number" step="0.01" value={forms.reservation.total_price} onChange={(event) => updateForm('reservation', 'total_price', event.target.value)} /></label>
            <label>Status
              <select value={forms.reservation.status} onChange={(event) => updateForm('reservation', 'status', event.target.value)}>
                <option value="PENDING">En attente</option>
                <option value="CONFIRMED">Confirmée</option>
                <option value="CANCELLED">Annulée</option>
                <option value="COMPLETED">Terminée</option>
              </select>
            </label>
          </div>
          <div className="form__actions">
            <button type="submit" className="button button--primary" disabled={saving === 'reservation'}>
              {saving === 'reservation' ? 'Enregistrement...' : 'Créer'}
            </button>
          </div>
        </form>

        <div className="list-card">
          <div className="list-card__header">
            <h3>Liste des réservations</h3>
            <span>{counts.reservations} éléments</span>
          </div>
          <div className="list">
            {data.reservations.map((reservation) => (
              <article key={reservation.id} className="list-item list-item--stacked">
                <div>
                  <strong>{reservation.reservation_number}</strong>
                  <p>
                    User #{reservation.user_id} · {reservation.reservation_type} · {reservation.status}
                  </p>
                  <small>
                    Prix total : {reservation.total_price} · Créée le {formatDate(reservation.created_at)}
                  </small>
                </div>
                <div className="list-item__actions">
                  <button type="button" className="button button--small" onClick={() => openFeedbackForReservation(reservation)}>
                    Laisser avis
                  </button>
                  <button type="button" className="button button--small button--danger" onClick={() => setInfo('L’annulation n’est pas encore exposée côté backend.')}>
                    Annuler
                  </button>
                </div>
              </article>
            ))}
            {data.reservations.length === 0 && <p className="empty-state">Aucune réservation disponible.</p>}
          </div>
        </div>
      </div>
    </SectionShell>
  );

  const profilePage = (
    <SectionShell
      title="Mon Profil"
      description="Infos personnelles, préférences et historique récent du voyageur connecté."
      actions={(
        <button type="button" className="button button--ghost" onClick={() => navigate('/my-reservations')}>
          Voir mes réservations
        </button>
      )}
    >
      <div className="split-layout">
        <article className="panel panel--soft">
          <p className="eyebrow">/profile</p>
          <h3>{currentUser ? `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || currentUser.username : sessionUser || 'voyageur'}</h3>
          <p>{currentUser?.email || 'Email non chargé depuis le service user.'}</p>
          <div className="mini-grid">
            <div className="mini-card"><span>Compte</span><strong>{currentUser?.role || 'USER'}</strong></div>
            <div className="mini-card"><span>Préférences</span><strong>Voyage orienté expérience</strong></div>
            <div className="mini-card"><span>Historique</span><strong>{data.reservations.length} réservations chargées</strong></div>
          </div>
        </article>
        <article className="panel panel--soft">
          <p className="eyebrow">Historique récent</p>
          <h3>Dernières réservations</h3>
          <div className="list">
            {data.reservations.slice(0, 3).map((reservation) => (
              <article key={reservation.id} className="list-item">
                <div>
                  <strong>{reservation.reservation_number}</strong>
                  <p>{reservation.reservation_type} · {reservation.status}</p>
                </div>
              </article>
            ))}
            {data.reservations.length === 0 && <p className="empty-state">Aucune réservation à afficher.</p>}
          </div>
        </article>
      </div>
    </SectionShell>
  );

  const adminPage = (
    <SectionShell
      title="Dashboard Admin"
      description="Statistiques, pilotage rapide et accès direct à la gestion des microservices."
      actions={(
        <button type="button" className="button button--ghost" onClick={loadDashboard}>
          Actualiser
        </button>
      )}
    >
      <div className="grid grid--overview">
        <div className="mini-grid">
          <StatCard label="Utilisateurs" value={adminStats?.totalUsers ?? counts.users} detail="Gestion user" />
          <StatCard label="Activités" value={adminStats?.totalActivities ?? counts.activities} detail="Gestion activity" />
          <StatCard label="Hébergements" value={adminStats?.totalAccommodations ?? counts.accommodations} detail="Gestion accommodation" />
          <StatCard label="Réservations" value={adminStats?.totalReservations ?? counts.reservations} detail="Flux Django" />
          <StatCard label="Feedback" value={adminStats?.totalFeedback ?? counts.feedback} detail="Feedback service" />
        </div>
        <div className="spotlight-grid">
          <article className="spotlight-card">
            <p className="spotlight-tag">/admin</p>
            <h3>Gestion rapide</h3>
            <p>Les boutons mènent directement aux pages métiers du front.</p>
          </article>
          <article className="spotlight-card">
            <p className="spotlight-tag">Back office</p>
            <h3>Users / hébergements / feedbacks</h3>
            <p>Tu gardes la visibilité sur les entités et les volumes chargés.</p>
          </article>
          <article className="spotlight-card">
            <p className="spotlight-tag">Réservations</p>
            <h3>{adminStats?.confirmedReservations ?? 0} confirmées</h3>
            <p>{adminStats?.pendingReservations ?? 0} en attente · {adminStats?.cancelledReservations ?? 0} annulées · {adminStats?.completedReservations ?? 0} terminées</p>
          </article>
        </div>
      </div>
    </SectionShell>
  );

  const overviewContent = (
    <div className="grid grid--overview">
      <div className="hero panel panel--hero">
        <div className="hero__copy">
          <p className="eyebrow">Microservices TrabelBuddy</p>
          <h1>Planifie, reserve et pilote chaque voyage depuis un seul cockpit.</h1>
          <p className="lead">
            TrabelBuddy centralise les parcours voyageurs: hebergements, activites, reservations et retours.
            Le front se connecte au gateway pour une experience fluide et cohérente.
          </p>
          <div className="hero__actions">
            <button type="button" className="button button--primary" onClick={() => navigate('/admin')}>
              Ouvrir le back office
            </button>
            <button type="button" className="button button--ghost" onClick={loadDashboard}>
              Recharger les donnees
            </button>
          </div>
        </div>
        <div className="hero__panel">
          <div className="mini-card">
            <span>Statut</span>
            <strong>{loading ? 'Chargement' : 'Prêt'}</strong>
            <small>Vite + React + gateway local</small>
          </div>
          <div className="mini-grid">
            <StatCard label="Utilisateurs" value={counts.users} detail="Service user:8085" />
            <StatCard label="Activités" value={counts.activities} detail="Service activity:8091" />
            <StatCard label="Hébergements" value={counts.accommodations} detail="Service accommodation:8081" />
            <StatCard label="Réservations" value={counts.reservations} detail="Service reservation:8000" />
            <StatCard label="Feedback" value={counts.feedback} detail="Service feedback:8082" />
          </div>
        </div>
      </div>

      <SectionShell
        title="Connexion rapide"
        description="Teste l’authentification du service user et conserve le token côté interface."
      >
        <form className="form grid-form" onSubmit={loginUser}>
          <label>
            Username
            <input
              value={forms.login.username}
              onChange={(event) => updateForm('login', 'username', event.target.value)}
              placeholder="admin"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={forms.login.password}
              onChange={(event) => updateForm('login', 'password', event.target.value)}
              placeholder="••••••••"
            />
          </label>
          <div className="form__actions">
            <button type="submit" className="button button--primary" disabled={saving === 'login'}>
              {saving === 'login' ? 'Connexion...' : 'Se connecter'}
            </button>
          </div>
        </form>
        {loginToken && <pre className="token-box">{loginToken}</pre>}
        {welcomeMessage && <p className="notice notice--soft">{welcomeMessage}</p>}
      </SectionShell>

      <SectionShell
        title="Inspirations voyage"
        description="Un apercu visuel pour garder l experience orientee destination et sejour."
      >
        <div className="spotlight-grid">
          {destinationHighlights.map((spot) => (
            <article key={spot.name} className="spotlight-card">
              <p className="spotlight-tag">{spot.tag}</p>
              <h3>{spot.name}</h3>
              <p>{spot.blurb}</p>
            </article>
          ))}
        </div>
      </SectionShell>
    </div>
  );

  if (!isAuthenticated) {
    return (
      <div className="app-shell login-shell">
        <div className="ambient ambient--one" />
        <div className="ambient ambient--two" />
        <section className="login-layout panel">
          <div className="login-copy">
            <p className="eyebrow">TrabelBuddy</p>
            <h1>Connecte-toi pour piloter tes voyages.</h1>
            <p className="lead">
              Accede au cockpit TrabelBuddy pour gerer utilisateurs, activites, hebergements, reservations et feedback.
            </p>
            <div className="spotlight-grid">
              {destinationHighlights.map((spot) => (
                <article key={spot.name} className="spotlight-card">
                  <p className="spotlight-tag">{spot.tag}</p>
                  <h3>{spot.name}</h3>
                  <p>{spot.blurb}</p>
                </article>
              ))}
            </div>
          </div>

          <form className="form form--card login-card" onSubmit={authMode === 'login' ? loginUser : registerUser}>
            <div className="form__header">
              <h3>{authMode === 'login' ? 'Connexion' : 'Create account'}</h3>
              <p>
                {authMode === 'login'
                  ? 'Utilise ton compte du microservice user.'
                  : 'Cree un compte puis connecte-toi a TrabelBuddy.'}
              </p>
            </div>
            {authMode === 'login' ? (
              <div className="grid-form login-grid">
                <label>
                  Username
                  <input
                    value={forms.login.username}
                    onChange={(event) => updateForm('login', 'username', event.target.value)}
                    placeholder="admin"
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={forms.login.password}
                    onChange={(event) => updateForm('login', 'password', event.target.value)}
                    placeholder="••••••••"
                  />
                </label>
              </div>
            ) : (
              <div className="grid-form login-grid">
                <label>
                  Username
                  <input
                    value={forms.user.username}
                    onChange={(event) => updateForm('user', 'username', event.target.value)}
                    placeholder="newuser"
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={forms.user.email}
                    onChange={(event) => updateForm('user', 'email', event.target.value)}
                    placeholder="email@example.com"
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={forms.user.password}
                    onChange={(event) => updateForm('user', 'password', event.target.value)}
                    placeholder="••••••••"
                  />
                </label>
                <label>
                  First name
                  <input
                    value={forms.user.firstName}
                    onChange={(event) => updateForm('user', 'firstName', event.target.value)}
                    placeholder="Amine"
                  />
                </label>
                <label>
                  Last name
                  <input
                    value={forms.user.lastName}
                    onChange={(event) => updateForm('user', 'lastName', event.target.value)}
                    placeholder="Ben Ali"
                  />
                </label>
                <label>
                  Nationality
                  <input
                    value={forms.user.nationality}
                    onChange={(event) => updateForm('user', 'nationality', event.target.value)}
                    placeholder="Tunisian"
                  />
                </label>
              </div>
            )}
            <div className="form__actions">
              <button
                type="submit"
                className="button button--primary"
                disabled={saving === 'login' || saving === 'register'}
              >
                {authMode === 'login'
                  ? saving === 'login'
                    ? 'Connexion...'
                    : 'Se connecter'
                  : saving === 'register'
                    ? 'Creation...'
                    : 'Creer le compte'}
              </button>
            </div>
            <div className="auth-switch">
              {authMode === 'login' ? (
                <p>
                  Pas encore de compte ?{' '}
                  <button
                    type="button"
                    className="auth-switch__link"
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                    }}
                  >
                    Create account
                  </button>
                </p>
              ) : (
                <p>
                  Deja inscrit ?{' '}
                  <button
                    type="button"
                    className="auth-switch__link"
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                    }}
                  >
                    Retour login
                  </button>
                </p>
              )}
            </div>
            {info && <div className="notice notice--success">{info}</div>}
            {error && <div className="notice notice--error">{error}</div>}
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient--one" />
      <div className="ambient ambient--two" />
      <header className="topbar">
        <div>
          <p className="eyebrow">TrabelBuddy</p>
          <h1>Travel Control Deck</h1>
          <p className="muted">Une interface orientee voyage pour orchestrer les microservices de la plateforme.</p>
        </div>
        <div className="topbar__meta">
          <span>Frontend port 5173</span>
          <span>API via gateway</span>
          <span>Connecte: {sessionUser || 'voyageur'}</span>
          <button type="button" className="button button--ghost button--small" onClick={logoutUser}>
            Logout
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Navigation principale">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === activeTab ? 'tab tab--active' : 'tab'}
            onClick={() => navigate(tab.path)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="content">
        {error && <div className="notice notice--error">{error}</div>}
        {info && <div className="notice notice--success">{info}</div>}
        {loading && <div className="notice">Chargement des données...</div>}

        {activeTab === 'overview' && overviewContent}

        {activeTab === 'users' && (
          <SectionShell
            title="Utilisateurs"
            description="CRUD complet sur le microservice user, avec formulaire de création et gestion du token de connexion."
            actions={(
              <button type="button" className="button button--ghost" onClick={() => resetForm('user')}>
                Réinitialiser
              </button>
            )}
          >
            <div className="split-layout">
              <form className="form form--card" onSubmit={saveUser}>
                <div className="form__header">
                  <h3>{editIds.user ? `Modifier l'utilisateur #${editIds.user}` : 'Nouvel utilisateur'}</h3>
                  <p>Les champs correspondent au modèle User du backend.</p>
                </div>
                <div className="grid-form">
                  <label>Username<input value={forms.user.username} onChange={(event) => updateForm('user', 'username', event.target.value)} /></label>
                  <label>Email<input type="email" value={forms.user.email} onChange={(event) => updateForm('user', 'email', event.target.value)} /></label>
                  <label>Password<input type="password" value={forms.user.password} onChange={(event) => updateForm('user', 'password', event.target.value)} /></label>
                  <label>First name<input value={forms.user.firstName} onChange={(event) => updateForm('user', 'firstName', event.target.value)} /></label>
                  <label>Last name<input value={forms.user.lastName} onChange={(event) => updateForm('user', 'lastName', event.target.value)} /></label>
                  <label>Phone number<input value={forms.user.phoneNumber} onChange={(event) => updateForm('user', 'phoneNumber', event.target.value)} /></label>
                  <label>Date of birth<input type="date" value={forms.user.dateOfBirth} onChange={(event) => updateForm('user', 'dateOfBirth', event.target.value)} /></label>
                  <label>Nationality<input value={forms.user.nationality} onChange={(event) => updateForm('user', 'nationality', event.target.value)} /></label>
                  <label>Role<input value={forms.user.role} onChange={(event) => updateForm('user', 'role', event.target.value)} /></label>
                </div>
                <div className="form__actions">
                  <button type="submit" className="button button--primary" disabled={saving === 'user'}>
                    {saving === 'user' ? 'Enregistrement...' : editIds.user ? 'Mettre à jour' : 'Créer'}
                  </button>
                  {editIds.user && (
                    <button type="button" className="button button--ghost" onClick={() => resetForm('user')}>
                      Annuler l’édition
                    </button>
                  )}
                </div>
              </form>

              <div className="list-card">
                <div className="list-card__header">
                  <h3>Liste des utilisateurs</h3>
                  <span>{counts.users} éléments</span>
                </div>
                <div className="list">
                  {data.users.map((user) => (
                    <article key={user.id} className="list-item">
                      <div>
                        <strong>{user.username}</strong>
                        <p>{user.email}</p>
                        <small>{user.role || 'USER'} - {user.nationality || 'Nationalité non renseignée'}</small>
                      </div>
                      <div className="list-item__actions">
                        <button type="button" className="button button--small" onClick={() => selectUser(user)}>
                          Éditer
                        </button>
                        <button type="button" className="button button--small button--danger" onClick={() => deleteUser(user.id)}>
                          Supprimer
                        </button>
                      </div>
                    </article>
                  ))}
                  {data.users.length === 0 && <p className="empty-state">Aucun utilisateur disponible.</p>}
                </div>
              </div>
            </div>
          </SectionShell>
        )}

        {activeTab === 'activities' && (
          <SectionShell
            title="Activités"
            description={isAdmin ? "Gestion experte des activités." : "Catalogue des activités disponibles."}
            actions={(
              isAdmin && (
                <button type="button" className="button button--ghost" onClick={() => resetForm('activity')}>
                  Réinitialiser
                </button>
              )
            )}
          >
            <div className="split-layout">
              {isAdmin && (
                <form className="form form--card" onSubmit={saveActivity}>
                  <div className="form__header">
                    <h3>{editIds.activity ? `Modifier l'activité #${editIds.activity}` : 'Nouvelle activité'}</h3>
                    <p>Le service activity attend seulement un nom et une description.</p>
                  </div>
                  <div className="grid-form">
                    <label>Name<input value={forms.activity.name} onChange={(event) => updateForm('activity', 'name', event.target.value)} /></label>
                    <label>Description<textarea rows="8" value={forms.activity.description} onChange={(event) => updateForm('activity', 'description', event.target.value)} /></label>
                  </div>
                  <div className="form__actions">
                    <button type="submit" className="button button--primary" disabled={saving === 'activity'}>
                      {saving === 'activity' ? 'Enregistrement...' : editIds.activity ? 'Mettre à jour' : 'Créer'}
                    </button>
                    {editIds.activity && (
                      <button type="button" className="button button--ghost" onClick={() => resetForm('activity')}>
                        Annuler l’édition
                      </button>
                    )}
                  </div>
                </form>
              )}

              <div className="list-card" style={!isAdmin ? { gridColumn: '1 / -1' } : {}}>
                <div className="list-card__header">
                  <h3>Catalogue des activités</h3>
                  <span>{counts.activities} éléments</span>
                </div>
                <div className="list">
                  {data.activities.map((activity) => (
                    <article key={activity.id} className="list-item list-item--stacked">
                      <div>
                        <strong>{activity.name}</strong>
                        <p>{activity.description || 'Aucune description.'}</p>
                        <small>Créé le {formatDate(activity.createdAt)}</small>
                      </div>
                      <div className="list-item__actions">
                        <button type="button" className="button button--small button--ghost" onClick={() => navigate(`/activities/${activity.id}`)}>
                          Détail
                        </button>
                        <button type="button" className="button button--small button--primary" onClick={() => prefillReservationFromActivity(activity)}>
                          Réserver
                        </button>
                        <button type="button" className="button button--small button--ghost" onClick={() => openFeedbackForActivity(activity)}>
                          Donner avis
                        </button>
                        {isAdmin && (
                          <>
                            <button type="button" className="button button--small" onClick={() => selectActivity(activity)}>
                              Éditer
                            </button>
                            <button type="button" className="button button--small button--danger" onClick={() => deleteActivity(activity.id)}>
                              Supprimer
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                  {data.activities.length === 0 && <p className="empty-state">Aucune activité disponible.</p>}
                </div>
              </div>
            </div>
          </SectionShell>
        )}

        {activeTab === 'accommodations' && (
          <SectionShell
            title="Hébergements"
            description="Recherche par location et gestion complète des hébergements."
            actions={(
              <div className="inline-actions">
                <input
                  className="inline-input"
                  placeholder="Filtrer par ville"
                  value={searchLocation}
                  onChange={(event) => setSearchLocation(event.target.value)}
                />
                <button type="button" className="button button--ghost" onClick={searchByLocation}>
                  Rechercher
                </button>
                <button type="button" className="button button--ghost" onClick={() => { setSearchLocation(''); loadDashboard(); }}>
                  Réinitialiser
                </button>
              </div>
            )}
          >
            <div className="split-layout">
              <form className="form form--card" onSubmit={saveAccommodation}>
                <div className="form__header">
                  <h3>{editIds.accommodation ? `Modifier l'hébergement #${editIds.accommodation}` : 'Nouvel hébergement'}</h3>
                  <p>Les amenities sont saisies sous forme de liste séparée par des virgules.</p>
                </div>
                <div className="grid-form">
                  <label>Name<input value={forms.accommodation.name} onChange={(event) => updateForm('accommodation', 'name', event.target.value)} /></label>
                  <label>Type<input value={forms.accommodation.type} onChange={(event) => updateForm('accommodation', 'type', event.target.value)} placeholder="Hotel, Hostel, Airbnb" /></label>
                  <label>Location<input value={forms.accommodation.location} onChange={(event) => updateForm('accommodation', 'location', event.target.value)} /></label>
                  <label>Price per night<input type="number" step="0.01" value={forms.accommodation.pricePerNight} onChange={(event) => updateForm('accommodation', 'pricePerNight', event.target.value)} /></label>
                  <label>Rating<input type="number" step="0.1" min="0" max="5" value={forms.accommodation.rating} onChange={(event) => updateForm('accommodation', 'rating', event.target.value)} /></label>
                  <label>Amenities<input value={forms.accommodation.amenities} onChange={(event) => updateForm('accommodation', 'amenities', event.target.value)} placeholder="Wi-Fi, Pool, Parking" /></label>
                  <label className="grid-span-2">Description<textarea rows="6" value={forms.accommodation.description} onChange={(event) => updateForm('accommodation', 'description', event.target.value)} /></label>
                </div>
                <div className="form__actions">
                  <button type="submit" className="button button--primary" disabled={saving === 'accommodation'}>
                    {saving === 'accommodation' ? 'Enregistrement...' : editIds.accommodation ? 'Mettre à jour' : 'Créer'}
                  </button>
                  {editIds.accommodation && (
                    <button type="button" className="button button--ghost" onClick={() => resetForm('accommodation')}>
                      Annuler l’édition
                    </button>
                  )}
                </div>
              </form>

              <div className="list-card">
                <div className="list-card__header">
                  <h3>Catalogue des hébergements</h3>
                  <span>{counts.accommodations} éléments</span>
                </div>
                <div className="list">
                  {data.accommodations.map((accommodation) => (
                    <article key={accommodation.id} className="list-item list-item--stacked">
                      <div>
                        <strong>{accommodation.name}</strong>
                        <p>{accommodation.location} · {accommodation.type || 'Type inconnu'}</p>
                        <small>
                          {accommodation.pricePerNight ?? 'N/A'} / nuit · note {accommodation.rating ?? 'N/A'}
                        </small>
                        {Array.isArray(accommodation.amenities) && accommodation.amenities.length > 0 && (
                          <div className="chips">
                            {accommodation.amenities.map((amenity) => (
                              <span key={amenity} className="chip">{amenity}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="list-item__actions">
                        <button type="button" className="button button--small button--ghost" onClick={() => navigate(`/hebergements/${accommodation.id}`)}>
                          Détail
                        </button>
                        <button type="button" className="button button--small" onClick={() => selectAccommodation(accommodation)}>
                          Éditer
                        </button>
                        <button type="button" className="button button--small button--danger" onClick={() => deleteAccommodation(accommodation.id)}>
                          Supprimer
                        </button>
                      </div>
                    </article>
                  ))}
                  {data.accommodations.length === 0 && <p className="empty-state">Aucun hébergement disponible.</p>}
                </div>
              </div>
            </div>
          </SectionShell>
        )}

        {activeTab === 'accommodation-detail' && accommodationDetailContent}
        {activeTab === 'activity-detail' && activityDetailContent}
        {activeTab === 'reservations' && reservationsPage}
        {activeTab === 'profile' && profilePage}
        {activeTab === 'admin' && adminPage}

        {activeTab === 'feedback' && (
          <SectionShell
            title="Feedback"
            description="Saisie d’un avis, puis filtrage par tripId pour le suivi des retours utilisateurs."
            actions={(
              <div className="inline-actions">
                <input
                  className="inline-input"
                  placeholder="tripId"
                  value={searchTripId}
                  onChange={(event) => setSearchTripId(event.target.value)}
                />
                <button type="button" className="button button--ghost" onClick={searchFeedbackByTrip}>
                  Filtrer
                </button>
                <button type="button" className="button button--ghost" onClick={() => { setSearchTripId(''); loadDashboard(); }}>
                  Réinitialiser
                </button>
              </div>
            )}
          >
            <div className="split-layout">
              <form className="form form--card" onSubmit={saveFeedback}>
                <div className="form__header">
                  <h3>Nouveau feedback</h3>
                  <p>Le backend expose surtout la création et la lecture des avis.</p>
                </div>
                <div className="grid-form">
                  <label>Trip ID<input type="number" value={forms.feedback.tripId} onChange={(event) => updateForm('feedback', 'tripId', event.target.value)} /></label>
                  <label>User ID<input type="number" value={forms.feedback.userId} onChange={(event) => updateForm('feedback', 'userId', event.target.value)} /></label>
                  <label>Rating<input type="number" min="0" max="5" value={forms.feedback.rating} onChange={(event) => updateForm('feedback', 'rating', event.target.value)} /></label>
                  <label className="grid-span-2">Comment<textarea rows="7" value={forms.feedback.comment} onChange={(event) => updateForm('feedback', 'comment', event.target.value)} /></label>
                </div>
                <div className="form__actions">
                  <button type="submit" className="button button--primary" disabled={saving === 'feedback'}>
                    {saving === 'feedback' ? 'Enregistrement...' : 'Ajouter'}
                  </button>
                </div>
              </form>

              <div className="list-card">
                <div className="list-card__header">
                  <h3>Retour des voyageurs</h3>
                  <span>{counts.feedback} éléments</span>
                </div>
                <div className="list">
                  {data.feedback.map((item) => (
                    <article key={item.id} className="list-item list-item--stacked">
                      <div>
                        <strong>{item.reservationId ? `Réservation Kafka #${item.reservationId}` : `Trip #${item.tripId}`} · User #{item.userId || 'Auto'}</strong>
                        <p>{item.comment || 'Aucun commentaire.'}</p>
                        <small>Note : {item.rating ?? 'N/A'}</small>
                      </div>
                    </article>
                  ))}
                  {data.feedback.length === 0 && <p className="empty-state">Aucun feedback disponible.</p>}
                </div>
              </div>
            </div>
          </SectionShell>
        )}
      </main>
    </div>
  );
}

export default App;
