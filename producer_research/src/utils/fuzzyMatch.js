const { distance: levenshtein } = require('fastest-levenshtein')

function normalize(str) {
  if (!str) return ''
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim()
}

function normalizePhone(phone) {
  if (!phone) return ''
  return phone.replace(/\D/g, '').slice(-10) // last 10 digits
}

function normalizeUrl(url) {
  if (!url) return ''
  return url.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')
}

function similarity(a, b) {
  const na = normalize(a)
  const nb = normalize(b)
  if (!na || !nb) return 0
  const maxLen = Math.max(na.length, nb.length)
  if (maxLen === 0) return 1
  return 1 - levenshtein(na, nb) / maxLen
}

function isDuplicate(a, b) {
  // Exact business name
  if (normalize(a.business_name) && normalize(a.business_name) === normalize(b.business_name)) {
    return { match: true, reason: 'exact_business_name' }
  }

  // Same phone
  const pa = normalizePhone(a.phone)
  const pb = normalizePhone(b.phone)
  if (pa && pb && pa === pb) {
    return { match: true, reason: 'same_phone' }
  }

  // Same email
  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) {
    return { match: true, reason: 'same_email' }
  }

  // Same website
  const wa = normalizeUrl(a.website)
  const wb = normalizeUrl(b.website)
  if (wa && wb && wa === wb) {
    return { match: true, reason: 'same_website' }
  }

  // Same Instagram
  if (a.instagram_handle && b.instagram_handle &&
      a.instagram_handle.toLowerCase().replace('@', '') === b.instagram_handle.toLowerCase().replace('@', '')) {
    return { match: true, reason: 'same_instagram' }
  }

  // Fuzzy name + same city
  if (a.address_city && b.address_city &&
      normalize(a.address_city) === normalize(b.address_city)) {
    const sim = similarity(a.business_name, b.business_name)
    if (sim > 0.85) {
      return { match: true, reason: `fuzzy_name_same_city (similarity: ${sim.toFixed(3)})` }
    }
  }

  // Nearby coordinates
  if (a.latitude && b.latitude && a.longitude && b.longitude) {
    if (Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01) {
      const nameSim = similarity(a.business_name, b.business_name)
      if (nameSim > 0.6) {
        return { match: true, reason: `nearby_coordinates_similar_name (${nameSim.toFixed(3)})` }
      }
    }
  }

  return { match: false }
}

function countPopulatedFields(record) {
  let count = 0
  for (const [key, val] of Object.entries(record)) {
    if (val != null && val !== '' && val !== false &&
        !(Array.isArray(val) && val.length === 0)) {
      count++
    }
  }
  return count
}

module.exports = { isDuplicate, similarity, normalize, normalizePhone, normalizeUrl, countPopulatedFields }
