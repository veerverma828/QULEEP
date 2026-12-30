import { BACKGROUNDS, ENVIRONMENTS, FINISHES } from '../viewer/options.js';
import { Section, Slider, Toggle } from './Controls.jsx';

export default function Inspector({ settings, update, hasHotspots }) {
  const finishLabel = FINISHES.find((item) => item.id === settings.finish)?.label;

  return (
    <>
      <Section title="Finish">
        <div className="swatches">
          {FINISHES.map((finish) => (
            <button
              key={finish.id}
              type="button"
              className={`swatch ${finish.color ? '' : 'swatch-original'}`}
              style={finish.color ? { '--swatch': finish.color } : undefined}
              aria-label={finish.label}
              aria-pressed={settings.finish === finish.id}
              title={finish.label}
              onClick={() => update({ finish: finish.id })}
            />
          ))}
        </div>
        <p className="caption">{finishLabel}</p>
      </Section>

      <Section title="Background">
        <div className="swatches">
          {BACKGROUNDS.map((color) => (
            <button
              key={color}
              type="button"
              className="swatch"
              style={{ '--swatch': color }}
              aria-label={`Background ${color}`}
              aria-pressed={settings.backgroundColor === color}
              onClick={() => update({ backgroundColor: color })}
            />
          ))}
        </div>
        <label className="picker">
          <span>Custom colour</span>
          <code>{settings.backgroundColor}</code>
          <input type="color" value={settings.backgroundColor} onChange={(e) => update({ backgroundColor: e.target.value })} />
        </label>
      </Section>

      <Section title="HDRI lighting">
        <div className="segmented" role="group" aria-label="Lighting preset">
          {ENVIRONMENTS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={settings.environment === preset.id}
              onClick={() => update({ environment: preset.id })}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <Slider label="Ambient" max={2} value={settings.ambient} onChange={(ambient) => update({ ambient })} />
        <Slider label="Directional" max={5} value={settings.directional} onChange={(directional) => update({ directional })} />
      </Section>

      <Section title="Display">
        <Toggle label="Wireframe" checked={settings.wireframe} onChange={(wireframe) => update({ wireframe })} />
        <Toggle label="Auto rotate" checked={settings.autoRotate} onChange={(autoRotate) => update({ autoRotate })} />
        <Toggle label="Hotspots" checked={hasHotspots && settings.hotspots} disabled={!hasHotspots} onChange={(hotspots) => update({ hotspots })} />
      </Section>
    </>
  );
}
