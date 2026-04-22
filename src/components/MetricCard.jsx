export default function MetricCard({ label, value, prefix = '$', suffix = '', color, small }) {
  const displayValue = typeof value === 'number'
    ? (Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    : value

  const textColor = color === 'green' ? '#4CAF7D'
    : color === 'red' ? '#E05C5C'
    : color === 'amber' ? '#F5A623'
    : '#e0ece6'

  return (
    <div className={`metric-card ${small ? 'metric-card-sm' : ''}`}>
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color: textColor }}>
        {prefix}{displayValue}{suffix}
      </div>
    </div>
  )
}
