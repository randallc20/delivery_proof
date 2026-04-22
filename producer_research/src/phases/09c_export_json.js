const fs = require('fs-extra')
const path = require('path')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

async function run(records, context) {
  await fs.writeJson(
    path.join(OUTPUT_DIR, '01_master', 'master_producers.json'),
    records,
    { spaces: 2 }
  )

  // Cluster summary
  if (context.clusterSummary) {
    await fs.writeJson(
      path.join(OUTPUT_DIR, '05_reports', 'clusters_summary.json'),
      context.clusterSummary,
      { spaces: 2 }
    )
  }
}

module.exports = { run }
