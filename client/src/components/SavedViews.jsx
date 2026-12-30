import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import { Section } from './Controls.jsx';

const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function SavedViews({ views, status, onSave, onApply }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    if (await onSave(name.trim() || undefined)) setName('');
    setSaving(false);
  };

  return (
    <Section title="Saved views">
      <form className="save-form" onSubmit={submit}>
        <input value={name} maxLength={60} placeholder="Name this view" aria-label="View name" onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="button" disabled={saving || status === 'offline'}>
          <Bookmark size={15} /> {saving ? 'Saving' : 'Save'}
        </button>
      </form>

      {status === 'loading' && <p className="caption">Loading saved views…</p>}
      {status === 'offline' && <p className="caption">Saved views are unavailable right now.</p>}
      {status === 'ready' && views.length === 0 && <p className="caption">No saved views yet.</p>}

      <ul className="views">
        {views.map((view) => (
          <li key={view._id}>
            <button type="button" onClick={() => onApply(view)}>
              <i style={{ background: view.backgroundColor }} />
              <span>
                <strong>{view.name}</strong>
                <small>
                  {formatDate(view.createdAt)}
                  {view.wireframe && ' · Wireframe'}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
