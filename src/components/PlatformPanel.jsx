import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ComposedChart, PieChart, Pie, Cell, Legend, ReferenceLine,
} from 'recharts'
import Slider from './Slider'
import MetricCard from './MetricCard'
import Callout from './Callout'

const COLORS = ['#4CAF7D', '#F5A623', '#5BA4D9']

const fmtK = (v) => {
  if (Math.abs(v) >= 1000) return '$' + (v / 1000).toFixed(1) + 'k'
  return '$' + v.toFixed(0)
}

export default function PlatformPanel({ inputs, setInputs, calc }) {
  const set = (key) => (val) => setInputs((p) => ({ ...p, [key]: val }))

  const { m7, months, platformPct, breakEvenSellers, freePeriodBurn, revenueMix, platformTake } = calc

  const roiColor = platformPct > 50 ? 'red' : platformPct > 35 ? 'amber' : 'green'

  const chartData = months.map((m) => ({
    name: `Mo ${m.month}`,
    revenue: Math.round(m.netRevenue * 100) / 100,
    profit: Math.round(m.profit * 100) / 100,
    isFreePeriod: m.isFreePeriod,
  }))

  return (
    <div className="panel">
      <h2 className="panel-title">Platform Economics</h2>

      <div className="input-section">
        <h4 className="input-section-title">Sellers</h4>
        <Slider label="Sellers at launch" value={inputs.sellersAtLaunch} onChange={set('sellersAtLaunch')} min={10} max={150} />
        <Slider label="Sellers by month 12" value={inputs.sellersByMonth12} onChange={set('sellersByMonth12')} min={50} max={300} />
        <Slider label="Avg seller monthly GMV" value={inputs.avgSellerGMV} onChange={set('avgSellerGMV')} min={200} max={6000} step={50} prefix="$" />
        <Slider label="Avg order size" value={inputs.avgOrderSize} onChange={set('avgOrderSize')} min={20} max={150} step={5} prefix="$" />
      </div>

      <div className="input-section">
        <h4 className="input-section-title">Costs</h4>
        <Slider label="Monthly marketing budget" value={inputs.marketingBudget} onChange={set('marketingBudget')} min={500} max={15000} step={100} prefix="$" />
        <Slider label="Platform hosting + tools" value={inputs.hostingCost} onChange={set('hostingCost')} min={100} max={3000} step={50} prefix="$" />
        <Slider label="Misc / legal / admin" value={inputs.miscCost} onChange={set('miscCost')} min={0} max={3000} step={50} prefix="$" />
        <div className="toggle-row">
          <label>Include delivery truck costs in P&L?</label>
          <button
            className={`toggle-btn ${inputs.includeDelivery ? 'toggle-on' : 'toggle-off'}`}
            onClick={() => setInputs((p) => ({ ...p, includeDelivery: !p.includeDelivery }))}
          >
            {inputs.includeDelivery ? 'Yes' : 'No'}
          </button>
        </div>
      </div>

      {/* Metrics — Month 7 */}
      <h4 className="input-section-title">Revenue Breakdown — Month 7</h4>
      <div className="metrics-grid">
        <MetricCard label="Subscription Revenue" value={m7.subscriptionRevenue} />
        <MetricCard label="Commission Revenue" value={m7.commissionRevenue} />
        <MetricCard label="Platform Fee Revenue" value={m7.platformFeeRevenue} />
        <MetricCard label="Stripe Fees" value={-m7.totalStripeFees} color="red" />
        <MetricCard label="Net Platform Revenue" value={m7.netRevenue} color={m7.netRevenue >= 0 ? 'green' : 'red'} />
      </div>

      <div className="metrics-grid">
        <MetricCard label="Total Costs" value={m7.totalCosts} color="amber" />
        <MetricCard label="Monthly P&L" value={m7.profit} color={m7.profit >= 0 ? 'green' : 'red'} />
        <MetricCard label="Monthly GMV" value={m7.totalGMV} />
        <MetricCard label="Transactions / mo" value={m7.transactions} prefix="" />
        <MetricCard label="Cost per Transaction" value={m7.transactions > 0 ? m7.totalCosts / m7.transactions : 0} />
      </div>

      {/* Chart 1: 12-Month Timeline */}
      <h4 className="input-section-title">12-Month Revenue & Profit</h4>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a3a2e" />
            <XAxis dataKey="name" tick={{ fill: '#8A9E97', fontSize: 11 }} />
            <YAxis tick={{ fill: '#8A9E97', fontSize: 11 }} tickFormatter={fmtK} />
            <Tooltip
              contentStyle={{ background: '#122a22', border: '1px solid #2a4f3e', borderRadius: 8 }}
              labelStyle={{ color: '#8A9E97' }}
              formatter={(v) => '$' + v.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            />
            <ReferenceLine y={0} stroke="#8A9E97" strokeDasharray="4 4" label={{ value: 'Break-even', fill: '#8A9E97', fontSize: 10 }} />
            <Bar dataKey="revenue" name="Net Revenue" radius={[4, 4, 0, 0]}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.isFreePeriod ? '#F5A623' : '#4CAF7D'} opacity={0.8} />
              ))}
            </Bar>
            <Line type="monotone" dataKey="profit" name="Profit/Loss" stroke="#E05C5C" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="chart-legend-note">
          <span style={{ color: '#F5A623' }}>■</span> Free period (Mo 1–6) &nbsp;
          <span style={{ color: '#4CAF7D' }}>■</span> Subscriptions active (Mo 7+) &nbsp;
          <span style={{ color: '#E05C5C' }}>—</span> Profit/Loss line
        </div>
      </div>

      {/* Chart 2: Revenue Mix Donut */}
      <h4 className="input-section-title">Revenue Mix — Month 7</h4>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={revenueMix}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={95}
              paddingAngle={3}
              dataKey="value"
              animationDuration={400}
            >
              {revenueMix.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#122a22', border: '1px solid #2a4f3e', borderRadius: 8 }}
              formatter={(v) => '$' + v.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            />
            <Legend
              formatter={(value, entry) => {
                const item = revenueMix.find((r) => r.name === value)
                const total = revenueMix.reduce((s, r) => s + r.value, 0)
                const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0
                return `${value}: $${item.value.toLocaleString(undefined, { maximumFractionDigits: 0 })} (${pct}%)`
              }}
              wrapperStyle={{ fontSize: 12, color: '#8A9E97' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Callout boxes */}
      <Callout type="amber" title="Free Period Warning (Months 1–6)">
        <p>During the free period, revenue is only commission + platform fees (no subscriptions).</p>
        <p className="mono-num">Monthly cash burn: <strong style={{ color: '#E05C5C' }}>${freePeriodBurn.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></p>
      </Callout>

      <Callout type={roiColor} title="Seller ROI Check">
        <p>At ${inputs.avgSellerGMV.toLocaleString()}/mo GMV, each seller pays the platform:</p>
        <p className="mono-num">
          ${platformTake.toLocaleString(undefined, { maximumFractionDigits: 2 })} = <strong style={{ color: roiColor === 'red' ? '#E05C5C' : roiColor === 'amber' ? '#F5A623' : '#4CAF7D' }}>
            {platformPct.toFixed(1)}% of their GMV
          </strong>
        </p>
        {platformPct > 50 && (
          <p style={{ color: '#E05C5C', fontWeight: 600 }}>
            ⚠ Platform take exceeds 50% — high risk for seller churn. Increase seller GMV or lower subscription.
          </p>
        )}
      </Callout>

      <Callout type="green" title="Break-even Seller Count">
        <p className="mono-num">
          You need <strong style={{ color: '#4CAF7D' }}>{breakEvenSellers === Infinity ? '∞' : breakEvenSellers}</strong> paying sellers to cover monthly costs of ${calc.totalFixedCosts.toLocaleString(undefined, { maximumFractionDigits: 0 })}.
        </p>
      </Callout>
    </div>
  )
}
