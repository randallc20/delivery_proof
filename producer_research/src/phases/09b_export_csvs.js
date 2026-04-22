const fs = require('fs-extra')
const path = require('path')
const config = require('../config')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

function escCsv(val) {
  if (val == null) return ''
  const s = String(val)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

function toCsv(headers, rows) {
  const lines = [headers.map(escCsv).join(',')]
  for (const row of rows) {
    lines.push(row.map(escCsv).join(','))
  }
  return lines.join('\n')
}

function masterRow(r) {
  return [
    r.id, r.business_name,
    [r.operator_first_name, r.operator_last_name].filter(Boolean).join(' '),
    r.primary_category, (r.products || []).join('; '),
    r.address_city, r.county, r.zone, r.cluster,
    r.distance_from_houston_miles ? r.distance_from_houston_miles.toFixed(1) : '',
    r.phone, r.email, r.instagram_handle, r.website,
    r.outreach_priority, (r.sells_at_markets || []).join('; '),
    r.description, r.regulatory_note, (r.source || []).join('; '),
    r.date_added ? r.date_added.split('T')[0] : '',
  ]
}

const MASTER_HEADERS = [
  'ID', 'Business Name', 'Operator Name', 'Primary Category', 'Products',
  'City', 'County', 'Zone', 'Cluster', 'Distance (mi)',
  'Phone', 'Email', 'Instagram', 'Website',
  'Outreach Priority', 'Markets Attended', 'Description', 'Regulatory Note', 'Sources', 'Date Added',
]

const OUTREACH_HEADERS = [
  'Priority', 'Business Name', 'Operator Name', 'Primary Category', 'Products',
  'City', 'Distance Miles', 'Cluster', 'Phone', 'Email', 'Instagram', 'Website',
  'Outreach Notes', 'Contact Attempted', 'Contact Date', 'Outcome',
]

function outreachRow(r) {
  return [
    r.outreach_priority, r.business_name,
    [r.operator_first_name, r.operator_last_name].filter(Boolean).join(' '),
    r.primary_category, (r.products || []).slice(0, 3).join('; '),
    r.address_city, r.distance_from_houston_miles ? r.distance_from_houston_miles.toFixed(1) : '',
    r.cluster, r.phone, r.email, r.instagram_handle, r.website,
    r.outreach_notes, '', '', '',
  ]
}

async function run(records, context) {
  // Master CSV
  const masterCsv = toCsv(MASTER_HEADERS, records.map(masterRow))
  await fs.writeFile(path.join(OUTPUT_DIR, '01_master', 'master_producers.csv'), masterCsv)

  // By zone
  for (const z of config.ZONES) {
    const zoneRecords = records.filter((r) => r.zone === z.zone)
    const csv = toCsv(MASTER_HEADERS, zoneRecords.map(masterRow))
    const filename = `zone${z.zone}_${z.label.toLowerCase().replace(/\s+/g, '_')}.csv`
    await fs.writeFile(path.join(OUTPUT_DIR, '02_by_zone', filename), csv)
  }

  // By category
  for (const cat of config.CATEGORIES) {
    const catRecords = records.filter((r) => r.primary_category === cat.name)
    const csv = toCsv(MASTER_HEADERS, catRecords.map(masterRow))
    await fs.writeFile(path.join(OUTPUT_DIR, '03_by_category', `${cat.file}.csv`), csv)
  }

  // By cluster
  const clusters = new Set(records.map((r) => r.cluster).filter(Boolean))
  for (const clusterName of clusters) {
    const clusterRecords = records.filter((r) => r.cluster === clusterName)
    const csv = toCsv(MASTER_HEADERS, clusterRecords.map(masterRow))
    const filename = `cluster_${clusterName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`
    await fs.writeFile(path.join(OUTPUT_DIR, '04_by_cluster', filename), csv)
  }

  // Outreach Zone 1
  const z1Outreach = records
    .filter((r) => r.zone === 1 && (r.outreach_priority === 'high' || r.outreach_priority === 'medium'))
    .filter((r) => r.outreach_priority !== 'partnership')
    .filter((r) => r.phone || r.email || r.instagram_handle)
    .sort((a, b) => {
      const pOrd = { high: 0, medium: 1 }
      const pa = pOrd[a.outreach_priority] ?? 2
      const pb = pOrd[b.outreach_priority] ?? 2
      if (pa !== pb) return pa - pb
      if ((a.cluster || '') !== (b.cluster || '')) return (a.cluster || '').localeCompare(b.cluster || '')
      return (a.distance_from_houston_miles || 0) - (b.distance_from_houston_miles || 0)
    })
  await fs.writeFile(
    path.join(OUTPUT_DIR, '00_START_HERE', 'outreach_zone1_calls.csv'),
    toCsv(OUTREACH_HEADERS, z1Outreach.map(outreachRow))
  )

  // Outreach Zone 2
  const z2Outreach = records
    .filter((r) => r.zone === 2 && (r.outreach_priority === 'high' || r.outreach_priority === 'medium'))
    .filter((r) => r.outreach_priority !== 'partnership')
    .filter((r) => r.phone || r.email || r.instagram_handle)
    .sort((a, b) => {
      const pOrd = { high: 0, medium: 1 }
      const pa = pOrd[a.outreach_priority] ?? 2
      const pb = pOrd[b.outreach_priority] ?? 2
      if (pa !== pb) return pa - pb
      return (a.distance_from_houston_miles || 0) - (b.distance_from_houston_miles || 0)
    })
  await fs.writeFile(
    path.join(OUTPUT_DIR, '00_START_HERE', 'outreach_zone2_calls.csv'),
    toCsv(OUTREACH_HEADERS, z2Outreach.map(outreachRow))
  )

  // Brewery partnerships
  const breweryHeaders = [
    'Business Name', 'City', 'Zone', 'Type', 'Phone', 'Website', 'Instagram',
    'Local Ingredients (Y/N)', 'What Ingredients', 'Outreach Angle', 'TABC Note',
    'Contact Attempted', 'Contact Date', 'Outcome',
  ]
  const breweries = records.filter((r) => r.outreach_priority === 'partnership')
  const breweryRows = breweries.map((r) => [
    r.business_name, r.address_city, r.zone,
    /cidery|cider/i.test(r.business_name) ? 'Cidery' :
    /meadery|mead/i.test(r.business_name) ? 'Meadery' : 'Brewery',
    r.phone, r.website, r.instagram_handle,
    '', '', 'Co-marketing partner',
    r.regulatory_note || config.BREWERY_TABC_NOTE,
    '', '', '',
  ])
  await fs.writeFile(
    path.join(OUTPUT_DIR, '00_START_HERE', 'brewery_partnerships.csv'),
    toCsv(breweryHeaders, breweryRows)
  )

  // Sources log
  if (context.sourcesLog) {
    const srcHeaders = ['Source', 'Queries Run', 'Records Found', 'Records After Dedup', 'Note']
    const srcRows = context.sourcesLog.map((s) => [
      s.source, s.queries_run, s.records_found, s.records_added || '', s.note || '',
    ])
    await fs.writeFile(path.join(OUTPUT_DIR, '05_reports', 'sources_log.csv'), toCsv(srcHeaders, srcRows))
  }

  // Data quality gaps
  const critical = ['phone', 'email', 'address_city', 'latitude', 'primary_category']
  const gapRecords = records.filter((r) => critical.some((f) => !r[f]))
  const gapHeaders = ['Business Name', 'City', 'Zone', 'Missing Fields', 'Source', 'Suggested Lookup']
  const gapRows = gapRecords.map((r) => {
    const missing = critical.filter((f) => !r[f])
    return [r.business_name, r.address_city, r.zone, missing.join(' | '), (r.source || []).join('; '), 'Manual web search']
  })
  await fs.writeFile(path.join(OUTPUT_DIR, '05_reports', 'data_quality_gaps.csv'), toCsv(gapHeaders, gapRows))
}

module.exports = { run }
