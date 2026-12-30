import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { DEMO_HOTSPOTS } from './demoModel.js';
import { SceneManager } from './SceneManager.js';

/** React wrapper: turns settings and the model source into SceneManager calls. */
const Viewer = forwardRef(function Viewer({ settings, source, onLoadingChange, onError }, ref) {
  const containerRef = useRef(null);
  const managerRef = useRef(null);
  const markerRefs = useRef({});
  const [activeSpot, setActiveSpot] = useState(null);
  const showHotspots = settings.hotspots && !source;

  useImperativeHandle(ref, () => ({
    resetView: () => managerRef.current.resetView(),
    snapshot: () => managerRef.current.snapshot(),
  }));

  useEffect(() => {
    const manager = new SceneManager(containerRef.current);
    managerRef.current = manager;
    return () => manager.dispose();
  }, []);

  useEffect(() => {
    const manager = managerRef.current;
    if (!source) {
      manager.showDemo();
      return undefined;
    }
    let current = true;
    onLoadingChange(true);
    manager
      .loadModel(source)
      .catch(() => current && onError('Could not load this model. The file may be damaged or no longer stored.'))
      .finally(() => current && onLoadingChange(false));
    return () => {
      current = false;
      onLoadingChange(false);
    };
  }, [source, onLoadingChange, onError]);

  useEffect(() => managerRef.current.setBackground(settings.backgroundColor), [settings.backgroundColor]);
  useEffect(() => managerRef.current.setWireframe(settings.wireframe), [settings.wireframe]);
  useEffect(() => managerRef.current.setFinish(settings.finish), [settings.finish]);
  useEffect(() => managerRef.current.setEnvironment(settings.environment), [settings.environment]);
  useEffect(() => managerRef.current.setAutoRotate(settings.autoRotate), [settings.autoRotate]);
  useEffect(() => managerRef.current.setLights(settings.ambient, settings.directional), [settings.ambient, settings.directional]);

  // Markers move every frame, so write to the DOM directly instead of re-rendering React.
  useEffect(() => {
    const manager = managerRef.current;
    manager.onFrame = showHotspots
      ? () => {
          for (const spot of DEMO_HOTSPOTS) {
            const node = markerRefs.current[spot.id];
            if (!node) continue;
            const { x, y, hidden } = manager.project(spot.position);
            node.style.transform = `translate(${x}px, ${y}px)`;
            node.classList.toggle('is-hidden', hidden);
            node.classList.toggle('is-flipped', x > manager.container.clientWidth - 240);
          }
        }
      : null;
    return () => {
      manager.onFrame = null;
    };
  }, [showHotspots]);

  return (
    <div className="viewer">
      <div className="viewer-canvas" ref={containerRef} />
      {showHotspots &&
        DEMO_HOTSPOTS.map((spot, index) => (
          <div key={spot.id} className="hotspot" ref={(node) => (markerRefs.current[spot.id] = node)}>
            <button
              type="button"
              aria-expanded={activeSpot === spot.id}
              aria-label={spot.title}
              onClick={() => setActiveSpot(activeSpot === spot.id ? null : spot.id)}
            >
              {index + 1}
            </button>
            {activeSpot === spot.id && (
              <div className="hotspot-card">
                <strong>{spot.title}</strong>
                <span>{spot.text}</span>
              </div>
            )}
          </div>
        ))}
    </div>
  );
});

export default Viewer;
