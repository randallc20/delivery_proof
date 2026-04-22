const logger = require('../utils/logger')
const config = require('../config')
const { makeRecord } = require('./01_search')

// Instagram and Facebook require authentication for API access.
// This phase documents the hashtags/groups to search manually and
// generates placeholder research tasks.

async function run(existingRecords = [], opts = {}) {
  if (opts.skipSocial) {
    logger.phase('Social', 'Skipped (--skip-social flag)')
    return { records: existingRecords, sourcesLog: [{ source: 'social_media', queries_run: 0, records_found: 0, note: 'skipped' }] }
  }

  logger.phase('Social Media', 'Documenting social media research tasks')

  const manualTasks = []

  // Instagram hashtag research tasks
  for (const tag of config.INSTAGRAM_HASHTAGS) {
    manualTasks.push({
      platform: 'Instagram',
      action: `Search hashtag #${tag}`,
      url: `https://www.instagram.com/explore/tags/${tag}/`,
      note: 'Look for producers with Houston/TX location tags. Record business name, handle, bio link, follower count.',
    })
  }

  // Facebook group research tasks
  const fbGroups = [
    'Houston Urban Farming', 'Houston Beekeepers', 'Backyard Chickens Houston',
    'Texas Homesteaders', 'HTX Local Food', 'Houston Herb Growers',
    'Buy Local Houston', 'Houston Craft Beer', 'Houston Brewery Community',
  ]
  for (const group of fbGroups) {
    manualTasks.push({
      platform: 'Facebook Group',
      action: `Search group: "${group}"`,
      note: 'Look for members who sell products. Record name, products, location.',
    })
  }

  // Nextdoor
  manualTasks.push({
    platform: 'Nextdoor',
    action: 'Search for "eggs", "honey", "herbs", "produce", "tamales" in Houston neighborhoods',
    note: 'Automated access not possible. Manual research required.',
  })

  // Craigslist
  manualTasks.push({
    platform: 'Craigslist',
    action: 'Browse https://houston.craigslist.org/search/grd',
    note: 'Farm and garden section. Look for local producers selling direct.',
  })

  logger.stat('Manual research tasks documented', manualTasks.length)
  logger.stat('Instagram hashtags', config.INSTAGRAM_HASHTAGS.length)
  logger.stat('Facebook groups', fbGroups.length)

  return {
    records: existingRecords,
    sourcesLog: [{
      source: 'social_media',
      queries_run: manualTasks.length,
      records_found: 0,
      note: 'Tasks documented for manual follow-up',
    }],
    manualTasks,
  }
}

module.exports = { run }
