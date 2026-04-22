const STYLES = {
  green: { border: '#4CAF7D', bg: 'rgba(76, 175, 125, 0.08)' },
  amber: { border: '#F5A623', bg: 'rgba(245, 166, 35, 0.08)' },
  red: { border: '#E05C5C', bg: 'rgba(224, 92, 92, 0.08)' },
}

export default function Callout({ type = 'green', title, children }) {
  const s = STYLES[type]
  return (
    <div
      className="callout"
      style={{
        borderLeft: `4px solid ${s.border}`,
        background: s.bg,
      }}
    >
      {title && <div className="callout-title" style={{ color: s.border }}>{title}</div>}
      <div className="callout-body">{children}</div>
    </div>
  )
}
