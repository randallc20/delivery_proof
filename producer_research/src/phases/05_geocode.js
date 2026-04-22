const logger = require('../utils/logger')
const { geocodeAddress, geocodeCity, getLog } = require('../utils/geocode')
const { distanceFromHouston, assignZone, driveTimeEstimate } = require('../utils/distance')
const cliProgress = require('cli-progress')

async function run(records, opts = {}) {
  logger.phase('Geocode', `Geocoding ${records.length} records`)

  const bar = new cliProgress.SingleBar({
    format: '  Geocoding |{bar}| {percentage}% | {value}/{total}',
    barCompleteChar: '█',
    barIncompleteChar: '░',
  })
  bar.start(records.length, 0)

  for (let i = 0; i < records.length; i++) {
    const r = records[i]

    // Skip if already geocoded
    if (r.latitude && r.longitude) {
      r.distance_from_houston_miles = distanceFromHouston(r.latitude, r.longitude)
      r.zone = assignZone(r.distance_from_houston_miles)
      r.drive_time_estimate_hours = driveTimeEstimate(r.distance_from_houston_miles)
      bar.update(i + 1)
      continue
    }

    // Try full address
    let result = null
    if (r.address_street && r.address_city) {
      const fullAddr = `${r.address_street}, ${r.address_city}, TX ${r.address_zip || ''}`.trim()
      result = await geocodeAddress(fullAddr)
    }

    // Fallback to city
    if (!result && r.address_city) {
      result = await geocodeCity(r.address_city)
    }

    if (result) {
      r.latitude = result.latitude
      r.longitude = result.longitude
      r.geocode_confidence = result.confidence
      if (!r.address_city && result.city) r.address_city = result.city
      if (!r.address_zip && result.zip) r.address_zip = result.zip
      if (!r.county && result.county) {
        r.county = result.county.replace(/\s*County$/i, '')
      }
    }

    // Calculate distance regardless
    if (r.latitude && r.longitude) {
      r.distance_from_houston_miles = distanceFromHouston(r.latitude, r.longitude)
      r.zone = assignZone(r.distance_from_houston_miles)
      r.drive_time_estimate_hours = driveTimeEstimate(r.distance_from_houston_miles)
    } else {
      // Default Houston-area for records with no location
      if (r.address_city && /houston/i.test(r.address_city)) {
        r.distance_from_houston_miles = 5
        r.zone = 1
        r.drive_time_estimate_hours = 0.12
        r.geocode_confidence = 'city_only'
      }
    }

    bar.update(i + 1)
  }

  bar.stop()

  const geocoded = records.filter((r) => r.latitude).length
  logger.stat('Geocoded', `${geocoded}/${records.length}`)
  logger.stat('Zone 1', records.filter((r) => r.zone === 1).length)
  logger.stat('Zone 2', records.filter((r) => r.zone === 2).length)

  return { records, geocodingLog: getLog() }
}

module.exports = { run }
