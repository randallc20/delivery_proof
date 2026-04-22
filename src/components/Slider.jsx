import { useId } from 'react'

export default function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  prefix = '',
  suffix = '',
}) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100

  return (
    <div className="slider-group">
      <div className="slider-header">
        <label htmlFor={id}>{label}</label>
        <span className="slider-pill">
          {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider-input"
        style={{
          background: `linear-gradient(to right, #4CAF7D ${pct}%, #2a3f36 ${pct}%)`,
        }}
      />
    </div>
  )
}
