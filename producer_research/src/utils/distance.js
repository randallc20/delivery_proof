const geolib = require('geolib')
const config = require('../config')

function distanceFromHouston(lat, lng) {
  if (!lat || !lng) return null
  const meters = geolib.getDistance(
    { latitude: config.HOUSTON_LAT, longitude: config.HOUSTON_LNG },
    { latitude: lat, longitude: lng }
  )
  return meters / 1609.344 // meters to miles
}

function assignZone(distanceMiles) {
  if (distanceMiles == null) return null
  for (const z of config.ZONES) {
    if (distanceMiles >= z.min && distanceMiles < z.max) return z.zone
  }
  return 6
}

function driveTimeEstimate(distanceMiles) {
  if (distanceMiles == null) return null
  return (distanceMiles * 1.3) / 55
}

function getZoneLabel(zone) {
  const z = config.ZONES.find((z) => z.zone === zone)
  return z ? z.label : 'Unknown'
}

module.exports = { distanceFromHouston, assignZone, driveTimeEstimate, getZoneLabel }
