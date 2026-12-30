import { Download, RotateCcw, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl, deleteSettings, fetchSettings, saveSettings, updateSettings, uploadModel } from './api/client.js';
import Inspector from './components/Inspector.jsx';
import SavedViews from './components/SavedViews.jsx';
import { DEFAULT_SETTINGS } from './viewer/options.js';
import { packModel } from './viewer/packGltf.js';
import { findProduct, PRODUCTS } from './viewer/products.js';
import Viewer from './viewer/Viewer.jsx';

const DEMO = PRODUCTS[0];

export default function App() {
  const viewerRef = useRef(null);
  const inputRef = useRef(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [model, setModel] = useState(DEMO);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState(null);
  const [views, setViews] = useState([]);
  const [progress, setProgress] = useState(null);
  const [viewsStatus, setViewsStatus] = useState('loading');

  const update = useCallback((patch) => setSettings((current) => ({ ...current, ...patch })), []);
  const showError = useCallback((text) => setNotice({ type: 'error', text }), []);

  // A model that cannot be loaded must not leave its name over the demo chair.
  const handleLoadError = useCallback(
    (text) => {
      showError(text);
      setModel(DEMO);
    },
    [showError],
  );

  useEffect(() => {
    fetchSettings()
      .then((items) => {
        setViews(items);
        setViewsStatus('ready');
      })
      .catch(() => setViewsStatus('offline'));
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleFiles = async (files) => {
    if (!files.length || busy) return;
    setBusy(true);
    try {
      const file = await packModel(files);
      setProgress(0);
      const saved = await uploadModel(file, setProgress);
      setModel({ url: saved.url, name: saved.originalName.replace(/\.(glb|gltf)$/i, '') });
      update({ finish: 'original' });
    } catch (error) {
      showError(error.message);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const currentView = () => {
    const { backgroundColor, wireframe, environment, finish } = settings;
    return { backgroundColor, wireframe, environment, finish, modelUrl: model.url, modelName: model.name.slice(0, 120) };
  };

  /** Sends a change to one saved view and mirrors the result in the list. */
  const changeView = async (id, request, success) => {
    try {
      const updated = await request();
      setViews((current) => (updated ? current.map((view) => (view._id === id ? updated : view)) : current.filter((view) => view._id !== id)));
      setNotice({ type: 'success', text: success });
      return true;
    } catch (error) {
      showError(error.message);
      return false;
    }
  };

  const handleRename = (id, name) => changeView(id, () => updateSettings(id, { name }), 'View renamed.');
  const handleOverwrite = (id) => changeView(id, () => updateSettings(id, currentView()), 'View updated.');
  const handleDelete = (id) => changeView(id, () => deleteSettings(id), 'View deleted.');

  const handleSave = async (name) => {
    try {
      const saved = await saveSettings({ name, ...currentView() });
      setViews((current) => [saved, ...current].slice(0, 12));
      setViewsStatus('ready');
      setNotice({ type: 'success', text: 'View saved.' });
      return true;
    } catch (error) {
      showError(error.message);
      return false;
    }
  };

  const applyView = (view) => {
    const { backgroundColor, wireframe, environment, finish, modelUrl, modelName } = view;
    update({ backgroundColor, wireframe, environment, finish });
    if (modelUrl !== model.url) setModel(findProduct(modelUrl) ?? { url: modelUrl, name: modelName || view.name });
  };

  // Each product starts in its own materials.
  const chooseProduct = (product) => {
    setModel(product);
    update({ finish: 'original' });
  };

  const isUpload = !findProduct(model.url);

  const download = () => {
    const link = document.createElement('a');
    link.href = viewerRef.current.snapshot();
    link.download = `${model.name}.png`;
    link.click();
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleFiles([...event.dataTransfer.files]);
  };

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="/">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>Formline</span>
          <em>Product Studio</em>
        </a>
        <div className="topbar-actions">
          {isUpload && (
            <button type="button" className="button button-quiet" onClick={() => setModel(DEMO)}>
              Back to collection
            </button>
          )}
          <button type="button" className="button button-primary" disabled={busy} onClick={() => inputRef.current.click()}>
            <Upload size={16} /> Upload model
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".glb,.gltf,.bin,.png,.jpg,.jpeg,.webp,.ktx2"
            multiple
            hidden
            onChange={(e) => {
              handleFiles([...e.target.files]);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      <main className="workspace">
        <div
          className="stage"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
          onDrop={onDrop}
        >
          <Viewer
            ref={viewerRef}
            settings={settings}
            source={model.url && assetUrl(model.url)}
            hotspots={findProduct(model.url)?.hotspots}
            onLoadingChange={setBusy}
            onError={handleLoadError}
          />

          <div className={`title-block ${isLight(settings.backgroundColor) ? 'on-light' : ''}`}>
            <p>{isUpload ? 'Your model' : 'Living collection'}</p>
            <h1 title={model.name}>{model.name}</h1>
            <div className="products" role="group" aria-label="Products">
              {PRODUCTS.map((product) => (
                <button key={product.label} type="button" aria-pressed={model.url === product.url} disabled={busy} onClick={() => chooseProduct(product)}>
                  {product.label}
                </button>
              ))}
            </div>
          </div>

          {model.credit && <small className={`credit ${isLight(settings.backgroundColor) ? 'on-light' : ''}`}>{model.credit}</small>}

          <div className="toolbar">
            <button type="button" onClick={() => viewerRef.current.resetView()}>
              <RotateCcw size={15} /> Reset view
            </button>
            <button type="button" onClick={download}>
              <Download size={15} /> Snapshot
            </button>
          </div>
          <p className={`hint ${isLight(settings.backgroundColor) ? 'on-light' : ''}`}>
            Drag to rotate · Scroll to zoom · Right drag to pan
          </p>

          {busy && (
            <div className="overlay" role="status">
              <span className="spinner" />
              {progress !== null && progress < 100 ? (
                <>
                  Uploading {progress}%
                  <progress value={progress} max="100" aria-label="Upload progress" />
                </>
              ) : (
                'Preparing model'
              )}
            </div>
          )}
          {dragging && <div className="overlay overlay-drop">Drop .glb, or .gltf with its files</div>}
          {notice && (
            <div className={`notice notice-${notice.type}`} role="alert">
              {notice.text}
            </div>
          )}
        </div>

        <aside className="panel">
          <Inspector settings={settings} update={update} hasHotspots={Boolean(findProduct(model.url)?.hotspots)} />
          <SavedViews views={views} status={viewsStatus} onSave={handleSave} onApply={applyView} onRename={handleRename} onOverwrite={handleOverwrite} onDelete={handleDelete} />
        </aside>
      </main>
    </div>
  );
}

function isLight(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}
