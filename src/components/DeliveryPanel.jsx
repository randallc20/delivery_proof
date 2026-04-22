import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, ReferenceLine, Area, ComposedChart, ReferenceArea,
} from 'recharts'
import Slider from './Slider'
import MetricCard from './MetricCard'
import Callout from './Callout'
import RouteCards from './RouteCards'

const fmtD = (v) => '$' + v.toFixed(2)

export default function DeliveryPanel({
  inputs,
  setInputs,
  calc,
  platformTransactions,
  neighborhoodPct,
  setNeighborhoodPct,
}) {
  const set = (key) => (val) => setInputs((p) => ({ ...p, [key]: val }))

  const {
    ordersPerMonth, driverMonthlyCost, fuelCostPerMonth, fixedOverhead,
    totalMonthlyCost, costPerOrder, revenuePerOrder, plPerOrder, totalMonthlyPL,
    totalEstimatedHours, scheduledHours, isOverCapacity, totalMins,
    loadMins, driveMins, stopMins, adminMins,
    volumeCurve, driverComparison, breakEvenFee, recommendedModel,
  } = calc

  // Delivery launch readiness
  const ordersPerDay = platformTransactions / 22
  const neighborhoodOrders = ordersPerDay * (neighborhoodPct / 100)
  const check1 = ordersPerDay >= 15
  const check2 = neighborhoodOrders >= 10
  const check3 = breakEvenFee <= 10
  const allReady = check1 && check2 && check3

  // Find break-even point for chart annotation
  const breakEvenVol = volumeCurve.find((d) => d.costPerOrder <= d.deliveryFee)

  return (
    <div className="panel">
      <h2 className="panel-title">Delivery Operation</h2>

      <div className="input-section">
        <h4 className="input-section-title">Vehicle</h4>
        <Slider label="Refrigerated van rental / mo" value={inputs.vanRental} onChange={set('vanRental')} min={800} max={5000} step={100} prefix="$" />
        <Slider label="Fuel price / gallon" value={inputs.fuelPrice} onChange={set('fuelPrice')} min={2.5} max={6} step={0.1} prefix="$" />
        <Slider label="Miles driven per route day" value={inputs.milesPerDay} onChange={set('milesPerDay')} min={20} max={200} step={5} />
        <Slider label="Van MPG" value={inputs.vanMPG} onChange={set('vanMPG')} min={8} max={20} />
        <Slider label="Monthly maintenance" value={inputs.maintenanceBudget} onChange={set('maintenanceBudget')} min={0} max={1000} step={50} prefix="$" />
        <Slider label="Commercial vehicle insurance / mo" value={inputs.insuranceCost} onChange={set('insuranceCost')} min={200} max={1200} step={50} prefix="$" />
        <Slider label="Cold supplies / mo" value={inputs.coldSupplies} onChange={set('coldSupplies')} min={0} max={500} step={25} prefix="$" />
      </div>

      <div className="input-section">
        <h4 className="input-section-title">Driver</h4>
        <Slider label="Delivery days / week" value={inputs.deliveryDaysPerWeek} onChange={set('deliveryDaysPerWeek')} min={1} max={7} />
        <Slider label="Hours per delivery day" value={inputs.hoursPerDay} onChange={set('hoursPerDay')} min={2} max={12} />
        <Slider label="Driver hourly rate" value={inputs.driverHourlyRate} onChange={set('driverHourlyRate')} min={15} max={40} prefix="$" />

        <div className="toggle-row">
          <label>Driver type</label>
          <div className="toggle-group">
            {[['w2', 'W-2'], ['1099', '1099'], ['gig', 'Gig']].map(([val, lbl]) => (
              <button
                key={val}
                className={`toggle-option ${inputs.driverType === val ? 'toggle-option-active' : ''}`}
                onClick={() => setInputs((p) => ({ ...p, driverType: val }))}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {inputs.driverType === 'gig' && (
          <Slider label="Per-delivery gig rate" value={inputs.gigRate} onChange={set('gigRate')} min={4} max={15} step={0.5} prefix="$" />
        )}
      </div>

      <div className="input-section">
        <h4 className="input-section-title">Order Volume</h4>
        <Slider label="Orders delivered / day" value={inputs.ordersPerDay} onChange={set('ordersPerDay')} min={5} max={120} />
        <Slider label="Avg minutes per drop-off" value={inputs.minsPerStop} onChange={set('minsPerStop')} min={2} max={15} />
        <Slider label="Delivery fee charged (X)" value={inputs.deliveryFee} onChange={set('deliveryFee')} min={0} max={25} step={0.5} prefix="$" />
      </div>

      {/* Cost Breakdown */}
      <h4 className="input-section-title">Monthly Cost Breakdown</h4>
      <div className="metrics-grid">
        <MetricCard label="Driver Cost / mo" value={driverMonthlyCost} />
        <MetricCard label="Fuel Cost / mo" value={fuelCostPerMonth} />
        <MetricCard label="Fixed Overhead / mo" value={fixedOverhead} />
        <MetricCard label="Total Delivery Cost / mo" value={totalMonthlyCost} color="amber" />
        <MetricCard label="Orders / mo" value={ordersPerMonth} prefix="" />
      </div>

      <div className="metrics-grid">
        <MetricCard label="Cost per Order" value={costPerOrder} color={costPerOrder > revenuePerOrder ? 'red' : 'green'} />
        <MetricCard label="Revenue per Order" value={revenuePerOrder} />
        <MetricCard label="Delivery P&L per Order" value={plPerOrder} color={plPerOrder >= 0 ? 'green' : 'red'} />
        <MetricCard label="Total Delivery P&L / mo" value={totalMonthlyPL} color={totalMonthlyPL >= 0 ? 'green' : 'red'} />
      </div>

      {/* Time math */}
      <h4 className="input-section-title">Delivery Day Time Math</h4>
      <div className="time-breakdown">
        <div className="time-row"><span>Loading / sorting</span><span className="mono-num">{loadMins} min</span></div>
        <div className="time-row"><span>Driving time</span><span className="mono-num">{Math.round(driveMins)} min</span></div>
        <div className="time-row"><span>Stop time ({inputs.ordersPerDay} × {inputs.minsPerStop} min)</span><span className="mono-num">{stopMins} min</span></div>
        <div className="time-row"><span>Admin / wrap-up</span><span className="mono-num">{adminMins} min</span></div>
        <div className="time-row time-row-total">
          <span>Total estimated</span>
          <span className="mono-num" style={{ color: isOverCapacity ? '#E05C5C' : '#4CAF7D' }}>
            {totalEstimatedHours.toFixed(1)} hrs
          </span>
        </div>
        <div className="time-row"><span>Scheduled shift</span><span className="mono-num">{scheduledHours} hrs</span></div>
        {isOverCapacity && (
          <div className="over-capacity-warning">⚠ Route is over capacity — estimated {Math.round(totalMins)} min vs {scheduledHours * 60} min shift</div>
        )}
      </div>

      {/* Chart 3: Cost per Order vs Volume */}
      <h4 className="input-section-title">Cost per Order vs. Daily Volume</h4>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={volumeCurve} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a3a2e" />
            <XAxis dataKey="orders" tick={{ fill: '#8A9E97', fontSize: 11 }} label={{ value: 'Orders/day', position: 'insideBottom', offset: -2, fill: '#8A9E97', fontSize: 11 }} />
            <YAxis tick={{ fill: '#8A9E97', fontSize: 11 }} tickFormatter={(v) => '$' + v.toFixed(0)} />
            <Tooltip
              contentStyle={{ background: '#122a22', border: '1px solid #2a4f3e', borderRadius: 8 }}
              formatter={(v, name) => ['$' + v.toFixed(2), name]}
            />
            {breakEvenVol && (
              <ReferenceArea x1={breakEvenVol.orders} x2={100} fill="#4CAF7D" fillOpacity={0.07} />
            )}
            <Line type="monotone" dataKey="costPerOrder" name="Cost/Order" stroke="#E05C5C" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="deliveryFee" name="Delivery Fee" stroke="#4CAF7D" strokeWidth={2} strokeDasharray="6 3" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Chart 4: Driver Model Comparison */}
      <h4 className="input-section-title">Driver Model Comparison (Monthly Cost)</h4>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={driverComparison} layout="vertical" margin={{ top: 5, right: 10, left: 100, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a3a2e" />
            <XAxis type="number" tick={{ fill: '#8A9E97', fontSize: 11 }} tickFormatter={(v) => '$' + (v / 1000).toFixed(1) + 'k'} />
            <YAxis type="category" dataKey="name" tick={{ fill: '#8A9E97', fontSize: 11 }} width={95} />
            <Tooltip
              contentStyle={{ background: '#122a22', border: '1px solid #2a4f3e', borderRadius: 8 }}
              formatter={(v) => '$' + v.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            />
            <Bar dataKey="cost" name="Monthly Cost" radius={[0, 4, 4, 0]}>
              {driverComparison.map((_, i) => (
                <Cell key={i} fill={['#4CAF7D', '#5BA4D9', '#F5A623', '#8A9E97'][i]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Delivery Launch Readiness */}
      <h4 className="input-section-title">Delivery Launch Readiness</h4>
      <Slider label="% orders in top neighborhood" value={neighborhoodPct} onChange={setNeighborhoodPct} min={5} max={80} suffix="%" />

      <div className="readiness-checks">
        <div className={`readiness-item ${check1 ? 'ready-yes' : 'ready-no'}`}>
          <span className="ready-icon">{check1 ? '✓' : '✗'}</span>
          Platform orders ≥ 15/day — currently {ordersPerDay.toFixed(1)}/day
        </div>
        <div className={`readiness-item ${check2 ? 'ready-yes' : 'ready-no'}`}>
          <span className="ready-icon">{check2 ? '✓' : '✗'}</span>
          Neighborhood concentration ≥ 10/day — currently {neighborhoodOrders.toFixed(1)}/day
        </div>
        <div className={`readiness-item ${check3 ? 'ready-yes' : 'ready-no'}`}>
          <span className="ready-icon">{check3 ? '✓' : '✗'}</span>
          Break-even delivery fee ≤ $10 — currently ${breakEvenFee.toFixed(2)}
        </div>
      </div>

      <Callout type={allReady ? 'green' : 'red'} title={allReady ? 'Ready to launch delivery' : 'Not yet — use pickup only'}>
        <p>Recommended model at {ordersPerMonth}/mo: <strong>{recommendedModel}</strong></p>
      </Callout>

      <RouteCards />
    </div>
  )
}
