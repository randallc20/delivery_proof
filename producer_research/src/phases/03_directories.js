const axios = require('axios')
const cheerio = require('cheerio')
const fs = require('fs-extra')
const path = require('path')
const logger = require('../utils/logger')
const { throttledRequest } = require('../utils/rateLimit')
const { makeRecord } = require('./01_search')

const axiosInst = axios.create()
const CACHE_DIR = path.join(__dirname, '..', '..', 'cache')

async function cachedGet(url) {
  const key = path.join(CACHE_DIR, Buffer.from(url).toString('base64').slice(0, 100) + '.html')
  if (await fs.pathExists(key)) {
    return { data: await fs.readFile(key, 'utf-8'), cached: true }
  }
  const resp = await throttledRequest(axiosInst, url)
  if (resp && resp.data) {
    await fs.ensureDir(CACHE_DIR)
    await fs.writeFile(key, typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data))
    return { data: resp.data, cached: false }
  }
  return null
}

async function searchLocalHarvest() {
  logger.info('directories', 'Searching LocalHarvest.org')
  const records = []
  const url = 'https://www.localharvest.org/search.jsp?jmp&lat=29.7604&lon=-95.3698&scale=7'
  const result = await cachedGet(url)
  if (!result) {
    logger.warn('directories', 'LocalHarvest returned no data')
    return records
  }

  const $ = cheerio.load(result.data)
  $('div.search-result, .listing, tr.farm-row, .member-listing').each((_, el) => {
    const name = $(el).find('h3 a, .farm-name a, a.name, .listing-title').first().text().trim()
    const loc = $(el).find('.location, .city, .address').first().text().trim()
    const desc = $(el).find('.description, .snippet, p').first().text().trim()
    const link = $(el).find('a').first().attr('href')

    if (name && name.length > 2) {
      const cityMatch = loc.match(/([^,]+),\s*TX/i)
      records.push(makeRecord({
        business_name: name,
        address_city: cityMatch ? cityMatch[1].trim() : null,
        description: desc.slice(0, 300) || null,
        website: link && link.startsWith('http') ? link : null,
        source: 'localharvest.org',
      }))
    }
  })

  logger.stat('  LocalHarvest', `${records.length} producers`)
  return records
}

async function searchUSDA() {
  logger.info('directories', 'Searching USDA Local Food Directory')
  const records = []
  const url = 'https://www.ams.usda.gov/local-food-directories/farmersmarkets?x=29.7604&y=-95.3698&radius=150'
  const result = await cachedGet(url)
  if (!result) {
    logger.warn('directories', 'USDA directory returned no data')
    return records
  }

  const $ = cheerio.load(result.data)
  $('tr, .market-row, .result-item, div.listing').each((_, el) => {
    const name = $(el).find('td:first-child, .name, h3').first().text().trim()
    const city = $(el).find('td:nth-child(2), .city').first().text().trim()
    if (name && name.length > 2 && !name.match(/^(Market|Name|Directory)/i)) {
      records.push(makeRecord({
        business_name: name,
        address_city: city || null,
        source: 'usda_local_food_directory',
      }))
    }
  })

  logger.stat('  USDA', `${records.length} entries`)
  return records
}

async function searchGoTexan() {
  logger.info('directories', 'Searching Go Texan directory')
  const records = []
  const url = 'https://www.gotexan.org/find-go-texan/search-results/?category=Farms+%26+Ranches&location=Houston%2C+TX&radius=150'
  const result = await cachedGet(url)
  if (!result) {
    logger.warn('directories', 'Go Texan returned no data')
    return records
  }

  const $ = cheerio.load(result.data)
  $('.member-listing, .search-result, .listing-card, .result').each((_, el) => {
    const name = $(el).find('h3, h2, .title, .name').first().text().trim()
    const loc = $(el).find('.location, .city, address').first().text().trim()
    const link = $(el).find('a').first().attr('href')

    if (name && name.length > 2) {
      const cityMatch = loc.match(/([^,]+),\s*TX/i)
      records.push(makeRecord({
        business_name: name,
        address_city: cityMatch ? cityMatch[1].trim() : null,
        website: link && link.startsWith('http') ? link : null,
        certifications: ['go texan'],
        source: 'gotexan.org',
      }))
    }
  })

  logger.stat('  Go Texan', `${records.length} producers`)
  return records
}

async function searchYelp(term) {
  logger.info('directories', `Searching Yelp: "${term}"`)
  const records = []
  const url = `https://www.yelp.com/search?find_desc=${encodeURIComponent(term)}&find_loc=Houston%2C+TX`
  const result = await cachedGet(url)
  if (!result) return records

  const $ = cheerio.load(result.data)
  // Yelp structures change frequently — best effort parse
  $('[data-testid="serp-ia-card"], .businessName, h3 a, .css-19v1rkv').each((_, el) => {
    const name = $(el).text().trim().replace(/^\d+\.\s*/, '')
    if (name && name.length > 2 && name.length < 80) {
      records.push(makeRecord({
        business_name: name,
        address_city: 'Houston',
        source: `yelp:${term}`,
      }))
    }
  })

  logger.stat(`  Yelp "${term}"`, `${records.length} results`)
  return records
}

async function run(existingRecords = [], opts = {}) {
  logger.phase('Directories', 'Searching official directories and listing sites')
  const allRecords = [...existingRecords]
  const sourcesLog = []

  // LocalHarvest
  const lh = await searchLocalHarvest()
  allRecords.push(...lh)
  sourcesLog.push({ source: 'localharvest.org', queries_run: 1, records_found: lh.length })

  // USDA
  const usda = await searchUSDA()
  allRecords.push(...usda)
  sourcesLog.push({ source: 'usda_local_food_directory', queries_run: 1, records_found: usda.length })

  // Go Texan
  const gt = await searchGoTexan()
  allRecords.push(...gt)
  sourcesLog.push({ source: 'gotexan.org', queries_run: 1, records_found: gt.length })

  // Yelp searches
  const yelpTerms = ['farm', 'honey', 'brewery', 'herb farm']
  for (const term of yelpTerms) {
    const yr = await searchYelp(term)
    allRecords.push(...yr)
    sourcesLog.push({ source: `yelp:${term}`, queries_run: 1, records_found: yr.length })
  }

  logger.stat('Total directory results', allRecords.length - existingRecords.length)
  return { records: allRecords, sourcesLog }
}

module.exports = { run }
