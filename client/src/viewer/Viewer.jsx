import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { SceneManager } from './SceneManager.js';

/** React wrapper: turns settings and the model source into SceneManager calls. */
const CARD_WIDTH = 200;

/** Opens the card to the right, else to the left, else underneath, so it never leaves the screen. */
function placeCard(node, x, y, width, height) {
  const fitsRight = x + 22 + CARD_WIDTH <= width - 8;
  const fitsLeft = x - 22 - CARD_WIDTH >= 8;
  const left = fitsRight ? 22 : fitsLeft ? -22 - CARD_WIDTH : Math.min(Math.max(x - CARD_WIDTH / 2, 8), width - CARD_WIDTH - 8) - x;
  node.style.setProperty('--card-left', `${left}px`);
  // Near the bottom edge the card opens upwards, clear of the toolbar.
  const nearBottom = y > height - 160;
  const top = nearBottom ? -92 : fitsRight || fitsLeft ? -18 : 22;
  node.style.setProperty('--card-top', `${top}px`);
}

const Viewer = forwardRef(function Viewer({ settings, source, hotspots, onLoadingChange, onError }, ref) {
  const containerRef = useRef(null);
  const managerRef = useRef(null);
  const markerRefs = useRef({});
  const [activeSpot, setActiveSpot] = useState(null);
  const showHotspots = settings.hotspots && Boolean(hotspots);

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

  // Tell the scene how much room the title and toolbar take, so they never cover the model.
  useEffect(() => {
    const stage = containerRef.current.closest('.stage');
    const measure = () => {
      const area = stage.getBoundingClientRect();
      // On wide screens the controls sit in the corners, clear of the model.
      if (area.width >= 560 && area.width > area.height * 1.1) return managerRef.current.setInsets(0, 0);
      const top = stage.querySelector('.title-block').getBoundingClientRect().bottom - area.top + 8;
      const lower = [...stage.querySelectorAll('.toolbar, .credit')].map((node) => node.getBoundingClientRect().top);
      return managerRef.current.setInsets(Math.round(top), Math.round(area.bottom - Math.min(...lower) + 6));
    };
    const observer = new ResizeObserver(measure);
    const watch = () => [stage, ...stage.querySelectorAll('.title-block, .toolbar, .credit')].forEach((node) => observer.observe(node));
    watch();
    const changes = new MutationObserver(() => {
      watch();
      measure();
    });
    changes.observe(stage, { childList: true });
    return () => {
      observer.disconnect();
      changes.disconnect();
    };
  }, []);

  // Markers move every frame, so write to the DOM directly instead of re-rendering React.
  useEffect(() => {
    const manager = managerRef.current;
    manager.onFrame = showHotspots
      ? () => {
          for (const spot of hotspots) {
            const node = markerRefs.current[spot.id];
            if (!node) continue;
            const { x, y, hidden } = manager.project(spot.position);
            node.style.transform = `translate(${x}px, ${y}px)`;
            node.classList.toggle('is-hidden', hidden);
            placeCard(node, x, y, manager.container.clientWidth, manager.container.clientHeight);
          }
        }
      : null;
    return () => {
      manager.onFrame = null;
    };
  }, [showHotspots, hotspots]);

  return (
    <div className="viewer">
      <div className="viewer-canvas" ref={containerRef} />
      {showHotspots &&
        hotspots.map((spot, index) => (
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
