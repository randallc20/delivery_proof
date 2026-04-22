const fmt = (v) =>
  typeof v === 'number'
    ? '$' + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : v

export default function SummaryBar({ platformRevenue, deliveryPL, combinedPL, gmv, totalOrders, breakEvenFee }) {
  const plColor = (v) => (v >= 0 ? '#4CAF7D' : '#E05C5C')

  return (
    <div className="summary-bar">
      <div className="summary-item">
        <span className="summary-label">Platform Revenue (Mo 7)</span>
        <span className="summary-value">{fmt(platformRevenue)}</span>
      </div>
      <div className="summary-item">
        <span className="summary-label">Delivery P&L / mo</span>
        <span className="summary-value" style={{ color: plColor(deliveryPL) }}>{fmt(deliveryPL)}</span>
      </div>
      <div className="summary-item summary-item-primary">
        <span className="summary-label">Combined Monthly P&L</span>
        <span className="summary-value summary-value-lg" style={{ color: plColor(combinedPL) }}>{fmt(combinedPL)}</span>
      </div>
      <div className="summary-item">
        <span className="summary-label">Monthly GMV</span>
        <span className="summary-value">{fmt(gmv)}</span>
      </div>
      <div className="summary-item">
        <span className="summary-label">Total Orders / mo</span>
        <span className="summary-value">{totalOrders.toLocaleString()}</span>
      </div>
      <div className="summary-item">
        <span className="summary-label">Break-even Delivery Fee</span>
        <span className="summary-value">{fmt(breakEvenFee)}</span>
      </div>
    </div>
  )
}
