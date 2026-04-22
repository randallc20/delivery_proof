const NodeGeocoder = require('node-geocoder')
const logger = require('./logger')

const geocoder = NodeGeocoder({ provider: 'openstreetmap', timeout: 10000 })

const cache = new Map()

async function geocodeAddress(address) {
  if (!address) return null

  const key = address.toLowerCase().trim()
  if (cache.has(key)) return cache.get(key)

  try {
    await new Promise((r) => setTimeout(r, 1100)) // OSM rate limit: 1/sec
    const results = await geocoder.geocode(address)
    if (results && results.length > 0) {
      const r = results[0]
      const result = {
        latitude: r.latitude,
        longitude: r.longitude,
        city: r.city || r.extra?.city || null,
        state: r.state || null,
        zip: r.zipcode || null,
        county: r.extra?.county || r.county || null,
        confidence: r.extra?.confidence || (r.streetName ? 'street_level' : 'city_only'),
        raw: address,
      }
      cache.set(key, result)
      return result
    }
  } catch (err) {
    logger.warn('geocode', `Failed to geocode: ${address} — ${err.message}`)
  }

  // Fallback: try city + state only
  const cityMatch = address.match(/,\s*([^,]+),\s*TX/i)
  if (cityMatch) {
    try {
      await new Promise((r) => setTimeout(r, 1100))
      const results = await geocoder.geocode(`${cityMatch[1]}, Texas`)
      if (results && results.length > 0) {
        const r = results[0]
        const result = {
          latitude: r.latitude,
          longitude: r.longitude,
          city: cityMatch[1].trim(),
          state: 'TX',
          zip: null,
          county: r.extra?.county || null,
          confidence: 'city_only',
          raw: address,
        }
        cache.set(key, result)
        return result
      }
    } catch {}
  }

  cache.set(key, null)
  return null
}

async function geocodeCity(city) {
  return geocodeAddress(`${city}, Texas, USA`)
}

function getLog() {
  const log = []
  for (const [address, result] of cache.entries()) {
    log.push({ address, result })
  }
  return log
}

module.exports = { geocodeAddress, geocodeCity, getLog }
