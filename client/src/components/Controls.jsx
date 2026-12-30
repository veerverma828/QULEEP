export function Section({ title, children }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Toggle({ label, checked, onChange, disabled }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

export function Slider({ label, value, max, onChange }) {
  return (
    <label className="slider">
      <span>
        {label}
        <output>{value.toFixed(1)}</output>
      </span>
      <input type="range" min="0" max={max} step="0.1" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
