const geolib = require('geolib')
const logger = require('../utils/logger')
const config = require('../config')

function findCluster(record) {
  // First try keyword match on city name
  if (record.address_city) {
    const city = record.address_city.toLowerCase()
    for (const c of config.CLUSTERS) {
      for (const kw of c.keywords) {
        if (city.includes(kw.toLowerCase())) {
          return c.name
        }
      }
    }
  }

  // Then try geographic proximity
  if (record.latitude && record.longitude) {
    let closest = null
    let closestDist = Infinity

    for (const c of config.CLUSTERS) {
      const dist = geolib.getDistance(
        { latitude: record.latitude, longitude: record.longitude },
        { latitude: c.lat, longitude: c.lng }
      ) / 1609.344 // to miles

      if (dist < closestDist) {
        closestDist = dist
        closest = c
      }
    }

    // Only assign if within reasonable range
    if (closest && closestDist < 30) {
      return closest.name
    }
  }

  // Default based on zone
  if (record.zone === 1) return 'Inner Loop Houston'
  if (record.zone === 2) return 'Near Suburbs (Unassigned)'

  return null
}

async function run(records, opts = {}) {
  logger.phase('Cluster', `Assigning geographic clusters to ${records.length} records`)

  for (const r of records) {
    r.cluster = findCluster(r)
  }

  // Summary
  const clusterCounts = {}
  for (const r of records) {
    if (r.cluster) {
      clusterCounts[r.cluster] = (clusterCounts[r.cluster] || 0) + 1
    }
  }

  const sorted = Object.entries(clusterCounts).sort((a, b) => b[1] - a[1])
  for (const [name, count] of sorted) {
    logger.stat(`  ${name}`, count)
  }

  const clusterSummary = sorted.map(([name, count]) => {
    const members = records.filter((r) => r.cluster === name)
    const categories = {}
    for (const m of members) {
      const cat = m.primary_category || 'Unknown'
      categories[cat] = (categories[cat] || 0) + 1
    }
    const topCats = Object.entries(categories).sort((a, b) => b[1] - a[1]).slice(0, 3)

    return {
      name,
      count,
      topCategories: topCats.map(([c, n]) => `${c} (${n})`),
      highPriority: members.filter((m) => m.outreach_priority === 'high').length,
      withPhone: members.filter((m) => m.phone).length,
      withInstagram: members.filter((m) => m.instagram_handle).length,
    }
  })

  return { records, clusterSummary }
}

module.exports = { run }
