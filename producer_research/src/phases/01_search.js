const axios = require('axios')
const cheerio = require('cheerio')
const fs = require('fs-extra')
const path = require('path')
const { v4: uuid } = require('uuid')
const { throttledRequest, getUA } = require('../utils/rateLimit')
const logger = require('../utils/logger')
const config = require('../config')

const CACHE_DIR = path.join(__dirname, '..', '..', 'cache')
const axiosInst = axios.create()

function cacheKey(url) {
  return path.join(CACHE_DIR, Buffer.from(url).toString('base64').slice(0, 100) + '.html')
}

async function cachedGet(url) {
  const cached = cacheKey(url)
  if (await fs.pathExists(cached)) {
    return { data: await fs.readFile(cached, 'utf-8'), cached: true }
  }
  const resp = await throttledRequest(axiosInst, url)
  if (resp && resp.data) {
    await fs.ensureDir(CACHE_DIR)
    await fs.writeFile(cached, typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data))
    return { data: resp.data, cached: false }
  }
  return null
}

function makeRecord(data) {
  return {
    id: uuid(),
    status: 'unverified',
    date_added: new Date().toISOString(),
    source: data.source ? [data.source] : [],
    business_name: data.business_name || null,
    operator_first_name: data.operator_first_name || null,
    operator_last_name: data.operator_last_name || null,
    categories: data.categories || [],
    primary_category: data.primary_category || null,
    products: data.products || [],
    description: data.description || null,
    certifications: data.certifications || [],
    production_method: data.production_method || 'unknown',
    scale: data.scale || null,
    regulatory_note: data.regulatory_note || null,
    address_street: data.address_street || null,
    address_city: data.address_city || null,
    address_state: 'TX',
    address_zip: data.address_zip || null,
    county: data.county || null,
    latitude: data.latitude || null,
    longitude: data.longitude || null,
    distance_from_houston_miles: null,
    drive_time_estimate_hours: null,
    zone: null,
    cluster: null,
    phone: data.phone || null,
    email: data.email || null,
    website: data.website || null,
    instagram_handle: data.instagram_handle || null,
    facebook_page: data.facebook_page || null,
    etsy_shop: data.etsy_shop || null,
    other_online_presence: data.other_online_presence || [],
    sells_at_markets: data.sells_at_markets || [],
    sells_online: data.sells_online || null,
    sells_direct_farm: data.sells_direct_farm || null,
    csa_available: data.csa_available || null,
    delivery_available: data.delivery_available || null,
    seasonal_only: data.seasonal_only || null,
    geocode_confidence: data.geocode_confidence || null,
    phone_source: data.phone_source || null,
    outreach_priority: null,
    outreach_notes: data.outreach_notes || null,
    contact_attempted: false,
    contact_date: null,
    contact_outcome: null,
  }
}

function extractFromSearchResults(html, source) {
  const records = []
  if (!html) return records
  const $ = cheerio.load(html)

  // Parse generic search result snippets for business names + locations
  $('div.g, div[data-hveid], .result, .sr, li.b_algo').each((_, el) => {
    const title = $(el).find('h3, h2, .result-title, a').first().text().trim()
    const snippet = $(el).find('.VwiC3b, .st, p, .b_caption p').first().text().trim()
    const link = $(el).find('a').first().attr('href') || ''

    if (!title || title.length < 3) return

    // Skip obvious non-producer results
    const skipPatterns = /youtube|reddit|yelp\.com\/biz_photos|tripadvisor|amazon|walmart|target|yelp\.com\/search/i
    if (skipPatterns.test(link)) return

    // Try to extract city from snippet
    const cityMatch = snippet.match(/(?:in|near|located in)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),?\s*(?:TX|Texas)/i)
    const phoneMatch = snippet.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/)

    records.push(makeRecord({
      business_name: title.replace(/\s*[-|–].*$/, '').trim(),
      address_city: cityMatch ? cityMatch[1] : null,
      phone: phoneMatch ? phoneMatch[0] : null,
      phone_source: phoneMatch ? 'scraped_unverified' : null,
      website: link.startsWith('http') ? link : null,
      description: snippet.slice(0, 300),
      source,
    }))
  })

  return records
}

async function searchBing(query) {
  const url = `https://www.bing.com/search?q=${encodeURIComponent(query)}&count=30`
  const result = await cachedGet(url)
  if (!result) return []
  return extractFromSearchResults(result.data, `bing:${query}`)
}

async function searchCategory(category, queries) {
  const allRecords = []
  for (const q of queries) {
    logger.info('search', `Searching: "${q}"`)
    const records = await searchBing(q)
    // Tag with category
    for (const r of records) {
      r.categories = [category]
      r.primary_category = category
    }
    allRecords.push(...records)
  }
  return allRecords
}

async function run(existingRecords = [], opts = {}) {
  logger.phase('Search', 'Querying web search engines for producers')
  const allRecords = [...existingRecords]
  const sourcesLog = []

  for (const [group, queries] of Object.entries(config.SEARCH_QUERIES)) {
    const catName = {
      honey: 'Honey & Bee Products',
      herbs: 'Herbs & Botanicals',
      produce: 'Fresh Produce & Vegetables',
      flowers: 'Flowers & Botanicals',
      eggs: 'Eggs & Poultry',
      specialty_food: 'Artisan Food Makers',
      tofu: 'Tofu, Tempeh & Fermented Soy',
      brewery: 'Craft Breweries',
      meat_seafood: 'Meat & Protein',
      dairy: 'Dairy & Cultured Products',
    }[group] || group

    const records = await searchCategory(catName, queries)
    allRecords.push(...records)

    sourcesLog.push({
      source: `web_search:${group}`,
      queries_run: queries.length,
      records_found: records.length,
    })

    logger.stat(`  ${group}`, `${records.length} results from ${queries.length} queries`)
  }

  logger.stat('Total search results', allRecords.length)
  return { records: allRecords, sourcesLog }
}

module.exports = { run, makeRecord }
