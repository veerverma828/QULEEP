import { Bookmark, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Section } from './Controls.jsx';

const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** One saved view: open it, or rename, overwrite and delete it. */
function ViewRow({ view, onApply, onRename, onOverwrite, onDelete }) {
  const [mode, setMode] = useState('idle'); // idle | renaming | confirming
  const [name, setName] = useState(view.name);
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    const done = await action();
    setBusy(false);
    if (done) setMode('idle');
  };

  if (mode === 'renaming') {
    return (
      <li>
        <form
          className="view-edit"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) run(() => onRename(view._id, name.trim()));
          }}
          onKeyDown={(event) => event.key === 'Escape' && setMode('idle')}
        >
          <input value={name} maxLength={60} autoFocus aria-label="New view name" onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="button" disabled={busy || !name.trim()}>Save</button>
          <button type="button" className="button button-quiet" onClick={() => setMode('idle')}>Cancel</button>
        </form>
      </li>
    );
  }

  if (mode === 'confirming') {
    return (
      <li>
        <div className="view-edit">
          <span>Delete “{view.name}”?</span>
          <button type="button" className="button button-danger" disabled={busy} onClick={() => run(() => onDelete(view._id))}>Delete</button>
          <button type="button" className="button button-quiet" onClick={() => setMode('idle')}>Cancel</button>
        </div>
      </li>
    );
  }

  return (
    <li className="view-row">
      <button type="button" className="view-open" onClick={() => onApply(view)}>
        <i style={{ background: view.backgroundColor }} />
        <span>
          <strong>{view.name}</strong>
          <small>
            {formatDate(view.createdAt)}
            {view.wireframe && ' · Wireframe'}
          </small>
        </span>
      </button>
      <button
        type="button"
        className="icon-button"
        title="Rename"
        aria-label={`Rename ${view.name}`}
        onClick={() => {
          setName(view.name);
          setMode('renaming');
        }}
      >
        <Pencil size={14} />
      </button>
      <button type="button" className="icon-button" title="Update with current settings" aria-label={`Update ${view.name} with current settings`} disabled={busy} onClick={() => run(() => onOverwrite(view._id))}>
        <RefreshCw size={14} />
      </button>
      <button type="button" className="icon-button" title="Delete" aria-label={`Delete ${view.name}`} onClick={() => setMode('confirming')}>
        <Trash2 size={14} />
      </button>
    </li>
  );
}

export default function SavedViews({ views, status, onSave, onApply, onRename, onOverwrite, onDelete }) {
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
          <ViewRow key={view._id} view={view} onApply={onApply} onRename={onRename} onOverwrite={onOverwrite} onDelete={onDelete} />
        ))}
      </ul>
    </Section>
  );
}
