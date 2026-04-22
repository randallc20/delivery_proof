import { useMemo } from 'react'
import {
  SELLER_SUB_PRICE,
  FREE_PERIOD_MONTHS,
  COMMISSION_RATE,
  PLATFORM_FEE,
  STRIPE_RATE,
  STRIPE_FLAT,
} from '../constants'

export function usePlatformCalc({
  sellersAtLaunch,
  sellersByMonth12,
  avgSellerGMV,
  avgOrderSize,
  marketingBudget,
  hostingCost,
  miscCost,
  includeDelivery,
  deliveryMonthlyCost,
}) {
  return useMemo(() => {
    // Helper: interpolate seller count for a given month (1-indexed)
    const sellersAtMonth = (m) => {
      const t = (m - 1) / 11
      return Math.round(sellersAtLaunch + (sellersByMonth12 - sellersAtLaunch) * t)
    }

    // Build 12-month timeline
    const months = Array.from({ length: 12 }, (_, i) => {
      const month = i + 1
      const sellers = sellersAtMonth(month)
      const isFreePeriod = month <= FREE_PERIOD_MONTHS
      const payingSellers = isFreePeriod ? 0 : sellers

      const totalGMV = sellers * avgSellerGMV
      const transactions = avgOrderSize > 0 ? Math.round(totalGMV / avgOrderSize) : 0

      const subscriptionRevenue = payingSellers * SELLER_SUB_PRICE
      const commissionRevenue = totalGMV * COMMISSION_RATE
      const platformFeeRevenue = transactions * PLATFORM_FEE

      const grossRevenue = subscriptionRevenue + commissionRevenue + platformFeeRevenue

      const stripePerTxn = (avgOrderSize + PLATFORM_FEE) * STRIPE_RATE + STRIPE_FLAT
      const totalStripeFees = transactions * stripePerTxn

      const netRevenue = grossRevenue - totalStripeFees

      const operatingCosts = marketingBudget + hostingCost + miscCost
      const totalCosts = operatingCosts + (includeDelivery ? deliveryMonthlyCost : 0)

      const profit = netRevenue - totalCosts

      return {
        month,
        sellers,
        payingSellers,
        isFreePeriod,
        totalGMV,
        transactions,
        subscriptionRevenue,
        commissionRevenue,
        platformFeeRevenue,
        grossRevenue,
        totalStripeFees,
        netRevenue,
        operatingCosts,
        totalCosts,
        profit,
      }
    })

    // Month 7 snapshot
    const m7 = months[6]

    // Seller ROI check at current avg GMV
    const platformTake = SELLER_SUB_PRICE + avgSellerGMV * COMMISSION_RATE
    const platformPct = avgSellerGMV > 0 ? (platformTake / avgSellerGMV) * 100 : 0

    // Break-even seller count
    // Revenue per paying seller = $500 + avgGMV * 2.5% + (avgGMV/avgOrderSize) * $5 - stripe fees
    const txnsPerSeller = avgOrderSize > 0 ? avgSellerGMV / avgOrderSize : 0
    const revenuePerSeller =
      SELLER_SUB_PRICE +
      avgSellerGMV * COMMISSION_RATE +
      txnsPerSeller * PLATFORM_FEE -
      txnsPerSeller * ((avgOrderSize + PLATFORM_FEE) * STRIPE_RATE + STRIPE_FLAT)

    const totalFixedCosts = marketingBudget + hostingCost + miscCost + (includeDelivery ? deliveryMonthlyCost : 0)
    const breakEvenSellers = revenuePerSeller > 0 ? Math.ceil(totalFixedCosts / revenuePerSeller) : Infinity

    // Free period monthly revenue (no subs)
    const freePeriodRevenue = m7.commissionRevenue + m7.platformFeeRevenue - m7.totalStripeFees
    const freePeriodBurn = totalFixedCosts - freePeriodRevenue

    // Revenue mix for donut chart (month 7)
    const revenueMix = [
      { name: 'Subscriptions', value: m7.subscriptionRevenue },
      { name: 'Commission', value: m7.commissionRevenue },
      { name: 'Platform Fees', value: m7.platformFeeRevenue },
    ]

    return {
      months,
      m7,
      platformTake,
      platformPct,
      breakEvenSellers,
      freePeriodRevenue,
      freePeriodBurn,
      revenueMix,
      totalFixedCosts,
    }
  }, [
    sellersAtLaunch,
    sellersByMonth12,
    avgSellerGMV,
    avgOrderSize,
    marketingBudget,
    hostingCost,
    miscCost,
    includeDelivery,
    deliveryMonthlyCost,
  ])
}
