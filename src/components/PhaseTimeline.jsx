const phases = [
  { phase: 'Months 1–6', trigger: 'Free period', seller: '0 subscription revenue', delivery: 'Pickup only' },
  { phase: 'Month 7', trigger: 'Subscriptions begin', seller: '$500/seller/month', delivery: 'Pickup only' },
  { phase: '150–400 orders/mo', trigger: 'Delivery demand emerging', seller: 'Established', delivery: 'DoorDash Drive API' },
  { phase: '400–800 orders/mo', trigger: 'Growth phase', seller: 'Scaling', delivery: 'Hybrid — own driver + overflow' },
  { phase: '800+ orders/mo', trigger: 'Scale', seller: 'Full seller base', delivery: 'In-house refrigerated fleet' },
]

export default function PhaseTimeline() {
  return (
    <div className="phase-timeline">
      <h3 className="section-title">Phase Timeline</h3>
      <div className="timeline-track">
        {phases.map((p, i) => (
          <div key={i} className="timeline-node">
            <div className="timeline-dot" />
            <div className="timeline-phase">{p.phase}</div>
            <div className="timeline-trigger">{p.trigger}</div>
            <div className="timeline-detail">{p.seller}</div>
            <div className="timeline-detail">{p.delivery}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
