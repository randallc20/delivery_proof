const fs = require('fs-extra')
const path = require('path')
const logger = require('../utils/logger')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

async function run(records, context) {
  logger.phase('Export', 'Generating all output files')

  // Ensure output directory structure
  const dirs = [
    '00_START_HERE', '01_master', '02_by_zone', '03_by_category',
    '04_by_cluster', '05_reports', '06_raw',
  ]
  for (const d of dirs) {
    await fs.ensureDir(path.join(OUTPUT_DIR, d))
  }

  // Run each export module
  const exportXlsx = require('./09a_export_xlsx')
  const exportCsvs = require('./09b_export_csvs')
  const exportJson = require('./09c_export_json')
  const exportHtml = require('./09d_export_html')
  const exportReadme = require('./09e_export_readme')
  const exportHowto = require('./09f_export_howto')

  await exportJson.run(records, context)
  logger.stat('  JSON', 'done')

  await exportCsvs.run(records, context)
  logger.stat('  CSVs', 'done')

  await exportXlsx.run(records, context)
  logger.stat('  Excel', 'done')

  await exportHtml.run(records, context)
  logger.stat('  HTML dashboard', 'done')

  await exportReadme.run(records, context)
  logger.stat('  README', 'done')

  await exportHowto.run(records, context)
  logger.stat('  HOW TO', 'done')

  // Write raw logs
  if (context.dedupLog) {
    await fs.writeJson(path.join(OUTPUT_DIR, '06_raw', 'deduplication_log.json'), context.dedupLog, { spaces: 2 })
  }
  if (context.geocodingLog) {
    await fs.writeJson(path.join(OUTPUT_DIR, '06_raw', 'geocoding_log.json'), context.geocodingLog, { spaces: 2 })
  }

  // Run metadata
  await fs.writeJson(path.join(OUTPUT_DIR, '06_raw', 'run_metadata.json'), {
    generated: new Date().toISOString(),
    total_records: records.length,
    duration_seconds: context.durationSeconds || 0,
    phases_run: context.phasesRun || [],
    version: '1.0',
  }, { spaces: 2 })

  logger.stat('Output directory', OUTPUT_DIR)
  return OUTPUT_DIR
}

module.exports = { run, OUTPUT_DIR }
