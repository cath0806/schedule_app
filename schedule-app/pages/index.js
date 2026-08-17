import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';

export default function Home() {
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [me, setMe] = useState(null); // my profile row
  const [friend, setFriend] = useState(null); // the other person's profile row
  const [events, setEvents] = useState([]);
  const [showPast, setShowPast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startLocal, setStartLocal] = useState('');
  const [endLocal, setEndLocal] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      router.push('/login');
      return;
    }

    setSession(session);

    const { data: profiles, error: profileErr } = await supabase
      .from('profiles')
      .select('*');

    if (profileErr) {
      setError(profileErr.message);
      setLoading(false);
      return;
    }

    const myProfile = profiles.find((p) => p.id === session.user.id);
    const theirProfile = profiles.find((p) => p.id !== session.user.id);
    setMe(myProfile);
    setFriend(theirProfile);

    await loadEvents();
    setLoading(false);
  }

  async function loadEvents() {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('start_time', { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setEvents(data);
  }

  async function handleAddEvent(e) {
    e.preventDefault();
    setError('');

    if (!startLocal) {
      setError('Please pick a start time.');
      return;
    }

    setSaving(true);

    // datetime-local inputs are interpreted as the browser's local time,
    // so new Date() + toISOString() correctly converts to UTC for storage.
    const startUtc = new Date(startLocal).toISOString();
    const endUtc = endLocal ? new Date(endLocal).toISOString() : null;

    const { error } = await supabase.from('events').insert({
      created_by: session.user.id,
      title,
      description,
      start_time: startUtc,
      end_time: endUtc,
    });

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setTitle('');
    setDescription('');
    setStartLocal('');
    setEndLocal('');
    await loadEvents();
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Delete this event?');
    if (!confirmed) return;

    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) {
      setError(error.message);
      return;
    }
    await loadEvents();
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  function formatInZone(isoString, timeZone) {
    if (!isoString) return '—';
    return new Date(isoString).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    });
  }

  if (loading) {
    return <div className="page-centered">Loading...</div>;
  }

  const now = new Date();
  const visibleEvents = events.filter((ev) =>
    showPast ? true : new Date(ev.start_time) >= now
  );

  return (
    <div className="page">
      <header className="topbar">
        <h1>Our Schedule</h1>
        <button className="secondary" onClick={handleSignOut}>Sign out</button>
      </header>

      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Add a plan</h2>
        <form onSubmit={handleAddEvent} className="event-form">
          <label>
            Title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>

          <label>
            Description (optional)
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </label>

          <div className="form-row">
            <label>
              Start (your local time)
              <input
                type="datetime-local"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                required
              />
            </label>

            <label>
              End (optional)
              <input
                type="datetime-local"
                value={endLocal}
                onChange={(e) => setEndLocal(e.target.value)}
              />
            </label>
          </div>

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Add to schedule'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="list-header">
          <h2>Upcoming plans</h2>
          <label className="toggle">
            <input
              type="checkbox"
              checked={showPast}
              onChange={(e) => setShowPast(e.target.checked)}
            />
            Show past events
          </label>
        </div>

        {visibleEvents.length === 0 && <p className="muted">Nothing here yet.</p>}

        <ul className="event-list">
          {visibleEvents.map((ev) => (
            <li key={ev.id} className="event-item">
              <div className="event-main">
                <strong>{ev.title}</strong>
                {ev.description && <p className="muted">{ev.description}</p>}
                <div className="times">
                  <span>You: {formatInZone(ev.start_time, me?.timezone)}</span>
                  {friend && (
                    <span>{friend.name}: {formatInZone(ev.start_time, friend.timezone)}</span>
                  )}
                </div>
              </div>
              {ev.created_by === session.user.id && (
                <button className="secondary small" onClick={() => handleDelete(ev.id)}>
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
