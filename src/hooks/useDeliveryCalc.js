import { useMemo } from 'react'
import {
  DOORDASH_PER_DELIVERY,
  W2_OVERHEAD,
  WEEKS_PER_MONTH,
  LOAD_MINUTES,
  ADMIN_MINUTES,
  AVG_DRIVING_SPEED_MPH,
} from '../constants'

export function useDeliveryCalc({
  vanRental,
  fuelPrice,
  milesPerDay,
  vanMPG,
  maintenanceBudget,
  insuranceCost,
  coldSupplies,
  deliveryDaysPerWeek,
  hoursPerDay,
  driverHourlyRate,
  driverType,
  gigRate,
  ordersPerDay,
  minsPerStop,
  deliveryFee,
}) {
  return useMemo(() => {
    const daysPerMonth = deliveryDaysPerWeek * WEEKS_PER_MONTH
    const ordersPerMonth = Math.round(ordersPerDay * daysPerMonth)

    // Driver cost
    let driverMonthlyCost
    if (driverType === 'gig') {
      driverMonthlyCost = ordersPerMonth * gigRate
    } else {
      const multiplier = driverType === 'w2' ? W2_OVERHEAD : 1.0
      driverMonthlyCost = driverHourlyRate * hoursPerDay * daysPerMonth * multiplier
    }

    // Fuel cost
    const fuelCostPerMonth = (milesPerDay * daysPerMonth / vanMPG) * fuelPrice

    // Fixed overhead
    const fixedOverhead = vanRental + insuranceCost + maintenanceBudget + coldSupplies

    // Total delivery cost
    const totalMonthlyCost = driverMonthlyCost + fuelCostPerMonth + fixedOverhead

    // Per-order metrics
    const costPerOrder = ordersPerMonth > 0 ? totalMonthlyCost / ordersPerMonth : 0
    const revenuePerOrder = deliveryFee
    const plPerOrder = revenuePerOrder - costPerOrder
    const totalMonthlyPL = plPerOrder * ordersPerMonth

    // Time math per delivery day
    const driveMins = (milesPerDay / AVG_DRIVING_SPEED_MPH) * 60
    const stopMins = ordersPerDay * minsPerStop
    const totalMins = LOAD_MINUTES + driveMins + stopMins + ADMIN_MINUTES
    const totalEstimatedHours = totalMins / 60
    const scheduledMins = hoursPerDay * 60
    const isOverCapacity = totalMins > scheduledMins

    // Cost per order at different volumes (for chart)
    const volumeCurve = Array.from({ length: 19 }, (_, i) => {
      const vol = (i + 1) * 5 + 5 // 10 to 100
      const monthlyOrders = Math.round(vol * daysPerMonth)
      let dCost
      if (driverType === 'gig') {
        dCost = monthlyOrders * gigRate
      } else {
        const mult = driverType === 'w2' ? W2_OVERHEAD : 1.0
        dCost = driverHourlyRate * hoursPerDay * daysPerMonth * mult
      }
      const fCost = (milesPerDay * daysPerMonth / vanMPG) * fuelPrice
      const total = dCost + fCost + fixedOverhead
      return {
        orders: vol,
        costPerOrder: monthlyOrders > 0 ? total / monthlyOrders : 0,
        deliveryFee,
      }
    })

    // Driver model comparison
    const w2Cost = driverHourlyRate * hoursPerDay * daysPerMonth * W2_OVERHEAD
    const contractorCost = driverHourlyRate * hoursPerDay * daysPerMonth
    const gigCost = ordersPerMonth * gigRate
    const doordashCost = ordersPerMonth * DOORDASH_PER_DELIVERY

    const driverComparison = [
      { name: 'W-2 Employee', cost: w2Cost + fuelCostPerMonth + fixedOverhead },
      { name: '1099 Contractor', cost: contractorCost + fuelCostPerMonth + fixedOverhead },
      { name: 'Per-delivery Gig', cost: gigCost + fuelCostPerMonth + fixedOverhead },
      { name: 'DoorDash Drive', cost: doordashCost },
    ]

    // Break-even delivery fee
    const breakEvenFee = costPerOrder

    // Recommended model
    let recommendedModel
    if (ordersPerMonth < 150) recommendedModel = 'Pickup only'
    else if (ordersPerMonth < 400) recommendedModel = 'DoorDash Drive API'
    else if (ordersPerMonth < 800) recommendedModel = 'Hybrid — own driver + DoorDash overflow'
    else recommendedModel = 'In-house refrigerated fleet'

    return {
      daysPerMonth,
      ordersPerMonth,
      driverMonthlyCost,
      fuelCostPerMonth,
      fixedOverhead,
      totalMonthlyCost,
      costPerOrder,
      revenuePerOrder,
      plPerOrder,
      totalMonthlyPL,
      totalEstimatedHours,
      scheduledHours: hoursPerDay,
      isOverCapacity,
      totalMins,
      loadMins: LOAD_MINUTES,
      driveMins,
      stopMins,
      adminMins: ADMIN_MINUTES,
      volumeCurve,
      driverComparison,
      breakEvenFee,
      recommendedModel,
    }
  }, [
    vanRental,
    fuelPrice,
    milesPerDay,
    vanMPG,
    maintenanceBudget,
    insuranceCost,
    coldSupplies,
    deliveryDaysPerWeek,
    hoursPerDay,
    driverHourlyRate,
    driverType,
    gigRate,
    ordersPerDay,
    minsPerStop,
    deliveryFee,
  ])
}
