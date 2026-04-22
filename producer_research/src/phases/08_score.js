const logger = require('../utils/logger')
const config = require('../config')

function scoreRecord(record) {
  // Brewery / TABC flagging
  const isBrewery = (record.categories || []).some((c) =>
    /brewery|breweries|cidery|meadery|mead|cider/i.test(c)
  ) || /brewery|brewing|brewpub|cidery|meadery/i.test(record.business_name || '')

  if (isBrewery) {
    record.regulatory_note = config.BREWERY_TABC_NOTE
    record.outreach_priority = 'partnership'
    record.outreach_notes = (record.outreach_notes || '') + ' TABC — partnership angle only.'
    if (!record.primary_category) record.primary_category = 'Craft Breweries'
    if (!record.categories.includes('Craft Breweries')) record.categories.push('Craft Breweries')
    return record
  }

  // Standard scoring
  const hasContact = !!(record.phone || record.email || record.instagram_handle)
  const isNearby = record.zone === 1 || record.zone === 2
  const hasPresence = !!(
    (record.sells_at_markets && record.sells_at_markets.length > 0) ||
    record.website ||
    record.instagram_handle
  )

  let score = 0
  if (hasContact) score++
  if (isNearby) score++
  if (hasPresence) score++

  if (score >= 3) record.outreach_priority = 'high'
  else if (score >= 2) record.outreach_priority = 'medium'
  else if (record.zone >= 5 || (!hasContact && !hasPresence)) record.outreach_priority = 'not_applicable'
  else record.outreach_priority = 'low'

  // Build outreach notes
  const notes = []
  if (record.instagram_handle) notes.push(`Instagram: ${record.instagram_handle}`)
  if (record.website) notes.push('Has website')
  if (record.sells_at_markets?.length) notes.push(`Attends: ${record.sells_at_markets.join(', ')}`)
  if (record.csa_available) notes.push('Offers CSA')
  if (record.outreach_notes) notes.push(record.outreach_notes)
  record.outreach_notes = notes.join('; ') || null

  return record
}

async function run(records, opts = {}) {
  logger.phase('Score', `Scoring outreach priority for ${records.length} records`)

  for (const r of records) {
    scoreRecord(r)
  }

  const counts = { high: 0, medium: 0, low: 0, partnership: 0, not_applicable: 0 }
  for (const r of records) {
    counts[r.outreach_priority] = (counts[r.outreach_priority] || 0) + 1
  }

  logger.stat('High priority', counts.high)
  logger.stat('Medium priority', counts.medium)
  logger.stat('Low priority', counts.low)
  logger.stat('Partnership (brewery)', counts.partnership)
  logger.stat('Not applicable', counts.not_applicable)

  return { records }
}

module.exports = { run }
