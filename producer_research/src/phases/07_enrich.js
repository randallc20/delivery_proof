const axios = require('axios')
const cheerio = require('cheerio')
const logger = require('../utils/logger')
const { throttledRequest } = require('../utils/rateLimit')
const cliProgress = require('cli-progress')

const axiosInst = axios.create()

function extractContactFromHtml(html) {
  if (!html) return {}
  const $ = cheerio.load(html)
  const text = $.text()
  const result = {}

  // Phone
  const phoneMatch = text.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/)
  if (phoneMatch) result.phone = phoneMatch[0]

  // Email
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
  if (emailMatch && !emailMatch[0].includes('example') && !emailMatch[0].includes('sentry'))
    result.email = emailMatch[0]

  // Instagram
  const igMatch = text.match(/instagram\.com\/([a-zA-Z0-9_.]+)/) ||
    html.match(/instagram\.com\/([a-zA-Z0-9_.]+)/)
  if (igMatch) result.instagram_handle = '@' + igMatch[1]

  // Facebook
  const fbMatch = html.match(/facebook\.com\/([a-zA-Z0-9.]+)/)
  if (fbMatch && !fbMatch[1].match(/^(sharer|share|dialog)/))
    result.facebook_page = 'https://facebook.com/' + fbMatch[1]

  return result
}

async function enrichRecord(record) {
  if (!record.website) return record

  // Skip known non-producer sites
  if (/yelp|google|facebook|instagram|twitter|youtube|reddit/i.test(record.website)) return record

  try {
    const resp = await throttledRequest(axiosInst, record.website)
    if (!resp || !resp.data) return record

    const html = typeof resp.data === 'string' ? resp.data : ''
    const extracted = extractContactFromHtml(html)

    // Only fill in missing fields
    if (!record.phone && extracted.phone) {
      record.phone = extracted.phone
      record.phone_source = 'scraped_unverified'
    }
    if (!record.email && extracted.email) {
      record.email = extracted.email
    }
    if (!record.instagram_handle && extracted.instagram_handle) {
      record.instagram_handle = extracted.instagram_handle
    }
    if (!record.facebook_page && extracted.facebook_page) {
      record.facebook_page = extracted.facebook_page
    }

    // Try to extract description from meta tags
    if (!record.description) {
      const $ = cheerio.load(html)
      const metaDesc = $('meta[name="description"]').attr('content') ||
        $('meta[property="og:description"]').attr('content')
      if (metaDesc) record.description = metaDesc.slice(0, 300)
    }
  } catch {
    // Silently skip failed enrichments
  }

  return record
}

async function run(records, opts = {}) {
  logger.phase('Enrich', `Enriching ${records.length} records from producer websites`)

  const withWebsite = records.filter((r) => r.website && !/yelp|google|facebook|instagram/i.test(r.website))
  logger.stat('Records with enrichable website', withWebsite.length)

  if (withWebsite.length === 0) {
    return { records }
  }

  const bar = new cliProgress.SingleBar({
    format: '  Enriching |{bar}| {percentage}% | {value}/{total}',
    barCompleteChar: '█',
    barIncompleteChar: '░',
  })
  bar.start(withWebsite.length, 0)

  for (let i = 0; i < withWebsite.length; i++) {
    await enrichRecord(withWebsite[i])
    bar.update(i + 1)
  }

  bar.stop()

  const phoneBefore = records.filter((r) => r.phone).length
  logger.stat('Records with phone (after enrich)', phoneBefore)
  logger.stat('Records with email (after enrich)', records.filter((r) => r.email).length)

  return { records }
}

module.exports = { run }
