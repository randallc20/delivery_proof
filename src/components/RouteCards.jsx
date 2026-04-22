const routes = [
  {
    id: 'A',
    name: 'Inner Loop Core',
    schedule: 'Tue + Sat',
    path: 'Heights → Montrose → Midtown → EaDo',
    miles: '~40 miles',
    note: 'Highest early buyer density. Launch this route first.',
    color: '#4CAF7D',
  },
  {
    id: 'B',
    name: 'Affluent West',
    schedule: 'Wed or Thu',
    path: 'River Oaks → Tanglewood → Memorial → Upper Kirby',
    miles: '~35 miles',
    note: 'Higher avg order value.',
    color: '#F5A623',
  },
  {
    id: 'C',
    name: 'Southwest Community',
    schedule: 'Saturday',
    path: 'West University → Bellaire → Meyerland',
    miles: '~30 miles',
    note: 'Family-oriented, community-dense.',
    color: '#5BA4D9',
  },
  {
    id: 'D',
    name: 'North Expansion',
    schedule: 'Phase 4 only',
    path: 'Spring → Cypress → The Woodlands',
    miles: '~80–100 miles',
    note: 'Only viable at 20+ orders per suburban run.',
    color: '#8A9E97',
  },
]

export default function RouteCards() {
  return (
    <div className="route-cards-section">
      <h3 className="section-title">Houston Route Cards</h3>
      <div className="route-grid">
        {routes.map((r) => (
          <div key={r.id} className="route-card" style={{ borderTop: `3px solid ${r.color}` }}>
            <div className="route-header">
              <span className="route-id" style={{ color: r.color }}>Route {r.id}</span>
              <span className="route-schedule">{r.schedule}</span>
            </div>
            <div className="route-name">{r.name}</div>
            <div className="route-path">{r.path}</div>
            <div className="route-miles">{r.miles}</div>
            <div className="route-note">{r.note}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
