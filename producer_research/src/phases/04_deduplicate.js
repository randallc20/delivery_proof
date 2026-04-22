const logger = require('../utils/logger')
const { isDuplicate, countPopulatedFields } = require('../utils/fuzzyMatch')

function mergeRecords(keep, drop) {
  const merged = { ...keep }
  const fieldsMerged = []

  for (const [key, val] of Object.entries(drop)) {
    if (key === 'id' || key === 'source' || key === 'date_added') continue

    const keepVal = merged[key]

    // Merge arrays
    if (Array.isArray(keepVal) && Array.isArray(val)) {
      const combined = [...new Set([...keepVal, ...val])]
      if (combined.length > keepVal.length) {
        merged[key] = combined
        fieldsMerged.push(key)
      }
      continue
    }

    // Fill nulls
    if ((keepVal == null || keepVal === '') && val != null && val !== '') {
      merged[key] = val
      fieldsMerged.push(key)
    }
  }

  // Merge sources
  merged.source = [...new Set([...(keep.source || []), ...(drop.source || [])])]

  return { merged, fieldsMerged }
}

async function run(records, opts = {}) {
  logger.phase('Deduplicate', `Deduplicating ${records.length} records`)
  const dedupLog = []
  const unique = []
  const dropped = new Set()

  // Sort by populated fields desc so the richest records are kept
  const sorted = [...records].sort((a, b) => countPopulatedFields(b) - countPopulatedFields(a))

  for (let i = 0; i < sorted.length; i++) {
    if (dropped.has(i)) continue

    let current = sorted[i]

    for (let j = i + 1; j < sorted.length; j++) {
      if (dropped.has(j)) continue

      const { match, reason } = isDuplicate(current, sorted[j])
      if (match) {
        const { merged, fieldsMerged } = mergeRecords(current, sorted[j])
        dedupLog.push({
          kept_id: current.id,
          kept_name: current.business_name,
          merged_id: sorted[j].id,
          merged_name: sorted[j].business_name,
          reason,
          fields_merged: fieldsMerged,
          timestamp: new Date().toISOString(),
        })
        current = merged
        dropped.add(j)
      }
    }

    unique.push(current)
  }

  const removedCount = records.length - unique.length
  logger.stat('Before dedup', records.length)
  logger.stat('After dedup', unique.length)
  logger.stat('Duplicates merged', removedCount)

  return { records: unique, dedupLog }
}

module.exports = { run }
