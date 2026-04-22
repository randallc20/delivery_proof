const config = require('../config')
const logger = require('./logger')

const domainTimestamps = new Map()

function getDomain(url) {
  try { return new URL(url).hostname } catch { return 'unknown' }
}

function randomDelay() {
  return config.RATE_LIMIT.minDelay + Math.random() * (config.RATE_LIMIT.maxDelay - config.RATE_LIMIT.minDelay)
}

function getUA() {
  return config.USER_AGENTS[Math.floor(Math.random() * config.USER_AGENTS.length)]
}

async function throttledRequest(axiosInstance, url, opts = {}) {
  const domain = getDomain(url)
  const lastReq = domainTimestamps.get(domain) || 0
  const elapsed = Date.now() - lastReq
  const delay = randomDelay()

  if (elapsed < delay) {
    await new Promise((r) => setTimeout(r, delay - elapsed))
  }

  const start = Date.now()
  domainTimestamps.set(domain, start)

  const headers = { 'User-Agent': getUA(), ...opts.headers }
  let attempts = 0
  const maxAttempts = 3

  while (attempts < maxAttempts) {
    attempts++
    try {
      const resp = await axiosInstance.get(url, { ...opts, headers, timeout: 15000 })
      logger.debug('http', `${resp.status} ${url} (${Date.now() - start}ms)`)
      return resp
    } catch (err) {
      const status = err.response?.status
      if (status === 429) {
        const backoff = config.RATE_LIMIT.backoffBase * attempts
        logger.warn('http', `429 rate limited on ${domain}, backing off ${backoff / 1000}s`)
        await new Promise((r) => setTimeout(r, backoff))
      } else if (status === 403 || status === 503) {
        logger.warn('http', `${status} blocked on ${url}`)
        return null
      } else if (attempts >= maxAttempts) {
        logger.error('http', `Failed after ${maxAttempts} attempts: ${url} — ${err.message}`)
        return null
      } else {
        await new Promise((r) => setTimeout(r, 2000 * attempts))
      }
    }
  }
  return null
}

module.exports = { throttledRequest, getUA }
