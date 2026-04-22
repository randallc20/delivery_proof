const XLSX = require('xlsx')
const path = require('path')
const config = require('../config')
const { getZoneLabel } = require('../utils/distance')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

function priorityFill(priority) {
  switch (priority) {
    case 'high': return { fgColor: { rgb: 'FFE6F4EA' } }
    case 'medium': return { fgColor: { rgb: 'FFFEF3C7' } }
    case 'partnership': return { fgColor: { rgb: 'FFF3E8FF' } }
    case 'not_applicable': return { fgColor: { rgb: 'FFFEE2E2' } }
    default: return null
  }
}

function buildMasterSheet(records) {
  const headers = [
    'ID', 'Business Name', 'Operator Name', 'Primary Category', 'Products',
    'City', 'County', 'Zone', 'Cluster', 'Distance (mi)', 'Phone', 'Email',
    'Instagram', 'Website', 'Outreach Priority', 'Has Contact', 'Markets Attended',
    'Description', 'Regulatory Note', 'Sources', 'Date Added',
  ]

  const rows = records.map((r) => [
    r.id,
    r.business_name,
    [r.operator_first_name, r.operator_last_name].filter(Boolean).join(' ') || '',
    r.primary_category || '',
    (r.products || []).join(', '),
    r.address_city || '',
    r.county || '',
    r.zone || '',
    r.cluster || '',
    r.distance_from_houston_miles ? r.distance_from_houston_miles.toFixed(1) : '',
    r.phone || '',
    r.email || '',
    r.instagram_handle || '',
    r.website || '',
    r.outreach_priority || '',
    r.phone || r.email || r.instagram_handle ? 'Yes' : 'No',
    (r.sells_at_markets || []).join(', '),
    r.description || '',
    r.regulatory_note || '',
    (r.source || []).join(', '),
    r.date_added ? r.date_added.split('T')[0] : '',
  ])

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = [
    { wch: 10 }, { wch: 30 }, { wch: 22 }, { wch: 22 }, { wch: 35 },
    { wch: 18 }, { wch: 18 }, { wch: 8 }, { wch: 25 }, { wch: 12 },
    { wch: 16 }, { wch: 28 }, { wch: 22 }, { wch: 30 }, { wch: 14 },
    { wch: 12 }, { wch: 30 }, { wch: 50 }, { wch: 40 }, { wch: 25 }, { wch: 12 },
  ]
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: headers.length - 1 } }) }

  return ws
}

function buildZoneSummary(records) {
  const headers = ['Zone', 'Label', 'Producer Count', 'Top Categories', '% With Contact', '% With Social', 'Avg Distance (mi)', 'Top Cluster']
  const rows = config.ZONES.map((z) => {
    const zoneRecords = records.filter((r) => r.zone === z.zone)
    const count = zoneRecords.length
    if (count === 0) return [z.zone, z.label, 0, '', '0%', '0%', '', '']

    const cats = {}
    zoneRecords.forEach((r) => { cats[r.primary_category || 'Unknown'] = (cats[r.primary_category || 'Unknown'] || 0) + 1 })
    const topCats = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => `${c} (${n})`).join(', ')

    const withContact = zoneRecords.filter((r) => r.phone || r.email).length
    const withSocial = zoneRecords.filter((r) => r.instagram_handle || r.facebook_page).length
    const avgDist = zoneRecords.reduce((s, r) => s + (r.distance_from_houston_miles || 0), 0) / count

    const clusters = {}
    zoneRecords.forEach((r) => { if (r.cluster) clusters[r.cluster] = (clusters[r.cluster] || 0) + 1 })
    const topCluster = Object.entries(clusters).sort((a, b) => b[1] - a[1])[0]

    return [
      z.zone, z.label, count, topCats,
      `${Math.round(withContact / count * 100)}%`,
      `${Math.round(withSocial / count * 100)}%`,
      avgDist.toFixed(1),
      topCluster ? topCluster[0] : '',
    ]
  })
  return XLSX.utils.aoa_to_sheet([headers, ...rows])
}

function buildCategorySummary(records) {
  const headers = ['Cat #', 'Category', 'Total', 'Zone 1+2', '% High Priority', '% With Contact', 'Top Examples']
  const rows = config.CATEGORIES.map((cat) => {
    const catRecords = records.filter((r) => r.primary_category === cat.name)
    const count = catRecords.length
    if (count === 0) return [cat.id, cat.name, 0, 0, '0%', '0%', '']

    const z12 = catRecords.filter((r) => r.zone === 1 || r.zone === 2).length
    const high = catRecords.filter((r) => r.outreach_priority === 'high').length
    const contact = catRecords.filter((r) => r.phone || r.email).length
    const examples = catRecords.slice(0, 3).map((r) => r.business_name).join(', ')

    return [cat.id, cat.name, count, z12, `${Math.round(high / count * 100)}%`, `${Math.round(contact / count * 100)}%`, examples]
  })
  return XLSX.utils.aoa_to_sheet([headers, ...rows])
}

function buildClusterMap(records, clusterSummary) {
  const headers = ['Cluster', 'Total', 'Top 3 Categories', 'High Priority', 'With Phone', 'With Instagram', 'Recommended Delivery Day']
  const rows = (clusterSummary || []).map((c) => [
    c.name, c.count, c.topCategories.join(', '),
    c.highPriority, c.withPhone, c.withInstagram,
    c.name.includes('Inner Loop') ? 'Tue + Sat' :
    c.name.includes('West') ? 'Wed' :
    c.name.includes('North') ? 'Thu' :
    c.name.includes('Southeast') ? 'Sat' : 'TBD',
  ])
  return XLSX.utils.aoa_to_sheet([headers, ...rows])
}

function buildBrewerySheet(records) {
  const headers = ['Brewery Name', 'City', 'Zone', 'Taproom Address', 'Phone', 'Website', 'Instagram', 'Specialty', 'Local Ingredients', 'Outreach Angle', 'TABC Note']
  const breweries = records.filter((r) => r.outreach_priority === 'partnership')
  const rows = breweries.map((r) => [
    r.business_name, r.address_city || '', r.zone || '',
    r.address_street || '', r.phone || '', r.website || '',
    r.instagram_handle || '', 'standard', '', 'Co-marketing partner',
    r.regulatory_note || config.BREWERY_TABC_NOTE,
  ])
  return XLSX.utils.aoa_to_sheet([headers, ...rows])
}

function buildDataGaps(records) {
  const headers = ['Business Name', 'City', 'Zone', 'Missing Fields', 'Source', 'Suggested Lookup']
  const critical = ['phone', 'email', 'address_city', 'latitude', 'primary_category']
  const gaps = records.filter((r) => {
    return critical.some((f) => !r[f])
  }).sort((a, b) => (a.zone || 99) - (b.zone || 99))

  const rows = gaps.map((r) => {
    const missing = critical.filter((f) => !r[f])
    return [
      r.business_name, r.address_city || '', r.zone || '',
      missing.join(' | '), (r.source || []).join(', '),
      missing.includes('phone') ? 'Search website or Google business listing' :
      missing.includes('address_city') ? 'Check original source for location' : 'Manual web search',
    ]
  })
  return XLSX.utils.aoa_to_sheet([headers, ...rows])
}

async function run(records, context) {
  const wb = XLSX.utils.book_new()

  XLSX.utils.book_append_sheet(wb, buildMasterSheet(records), 'Master List')
  XLSX.utils.book_append_sheet(wb, buildZoneSummary(records), 'Zone Summary')
  XLSX.utils.book_append_sheet(wb, buildCategorySummary(records), 'Category Summary')
  XLSX.utils.book_append_sheet(wb, buildClusterMap(records, context.clusterSummary), 'Cluster Map')
  XLSX.utils.book_append_sheet(wb, buildBrewerySheet(records), 'Brewery Partners')
  XLSX.utils.book_append_sheet(wb, buildDataGaps(records), 'Data Gaps')

  XLSX.writeFile(wb, path.join(OUTPUT_DIR, '01_master', 'master_producers.xlsx'))
}

module.exports = { run }
