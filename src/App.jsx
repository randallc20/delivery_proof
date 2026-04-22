import { useState } from 'react'
import SummaryBar from './components/SummaryBar'
import PlatformPanel from './components/PlatformPanel'
import DeliveryPanel from './components/DeliveryPanel'
import PhaseTimeline from './components/PhaseTimeline'
import { usePlatformCalc } from './hooks/usePlatformCalc'
import { useDeliveryCalc } from './hooks/useDeliveryCalc'
import './App.css'

function App() {
  const [platformInputs, setPlatformInputs] = useState({
    sellersAtLaunch: 50,
    sellersByMonth12: 100,
    avgSellerGMV: 800,
    avgOrderSize: 45,
    marketingBudget: 3000,
    hostingCost: 400,
    miscCost: 500,
    includeDelivery: false,
  })

  const [deliveryInputs, setDeliveryInputs] = useState({
    vanRental: 1800,
    fuelPrice: 3.2,
    milesPerDay: 80,
    vanMPG: 12,
    maintenanceBudget: 200,
    insuranceCost: 350,
    coldSupplies: 100,
    deliveryDaysPerWeek: 3,
    hoursPerDay: 6,
    driverHourlyRate: 20,
    driverType: '1099',
    gigRate: 6.5,
    ordersPerDay: 30,
    minsPerStop: 5,
    deliveryFee: 8,
  })

  const [neighborhoodPct, setNeighborhoodPct] = useState(40)

  const deliveryCalc = useDeliveryCalc(deliveryInputs)

  const platformCalc = usePlatformCalc({
    ...platformInputs,
    includeDelivery: platformInputs.includeDelivery,
    deliveryMonthlyCost: deliveryCalc.totalMonthlyCost,
  })

  const combinedPL = platformCalc.m7.profit + deliveryCalc.totalMonthlyPL

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Houston Farmers Market</h1>
        <span className="app-subtitle">Financial Viability Dashboard</span>
      </header>

      <SummaryBar
        platformRevenue={platformCalc.m7.netRevenue}
        deliveryPL={deliveryCalc.totalMonthlyPL}
        combinedPL={combinedPL}
        gmv={platformCalc.m7.totalGMV}
        totalOrders={platformCalc.m7.transactions}
        breakEvenFee={deliveryCalc.breakEvenFee}
      />

      <div className="panels">
        <PlatformPanel
          inputs={platformInputs}
          setInputs={setPlatformInputs}
          calc={platformCalc}
        />
        <DeliveryPanel
          inputs={deliveryInputs}
          setInputs={setDeliveryInputs}
          calc={deliveryCalc}
          platformTransactions={platformCalc.m7.transactions}
          neighborhoodPct={neighborhoodPct}
          setNeighborhoodPct={setNeighborhoodPct}
        />
      </div>

      <div className="business-model-ref">
        <h3 className="section-title">Business Model (Fixed)</h3>
        <div className="bm-grid">
          <div className="bm-item"><span className="bm-label">Seller subscription</span><span className="mono-num">$500/mo after 6-mo free</span></div>
          <div className="bm-item"><span className="bm-label">Commission</span><span className="mono-num">2.5% per transaction</span></div>
          <div className="bm-item"><span className="bm-label">Buyer platform fee</span><span className="mono-num">$5 flat per order</span></div>
          <div className="bm-item"><span className="bm-label">Stripe fees</span><span className="mono-num">2.9% + $0.30/txn</span></div>
          <div className="bm-item"><span className="bm-label">Advertising</span><span className="mono-num">Never</span></div>
          <div className="bm-item"><span className="bm-label">Buyer membership</span><span className="mono-num">None</span></div>
        </div>
      </div>

      <PhaseTimeline />
    </div>
  )
}

export default App
