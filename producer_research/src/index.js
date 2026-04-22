const fs = require('fs-extra')
const path = require('path')
const chalk = require('chalk')
const logger = require('./utils/logger')

// Parse CLI args
const args = process.argv.slice(2)
const flags = {
  full: args.includes('--full'),
  phase: args.find((a, i) => args[i - 1] === '--phase'),
  exportOnly: args.includes('--export-only'),
  verbose: args.includes('--verbose'),
  skipSocial: args.includes('--skip-social'),
  resume: args.includes('--resume'),
}

// If no flags provided, default to full
if (!flags.full && !flags.phase && !flags.exportOnly) {
  flags.full = true
}

const STATE_FILE = path.join(__dirname, '..', 'cache', 'pipeline_state.json')

async function loadState() {
  if (flags.resume && await fs.pathExists(STATE_FILE)) {
    const state = await fs.readJson(STATE_FILE)
    console.log(chalk.yellow(`Resuming from phase: ${state.lastCompletedPhase || 'start'}`))
    return state
  }
  return { records: [], lastCompletedPhase: null, sourcesLog: [], phasesRun: [], startTime: Date.now() }
}

async function saveState(state) {
  await fs.ensureDir(path.dirname(STATE_FILE))
  await fs.writeJson(STATE_FILE, state, { spaces: 2 })
}

async function main() {
  const startTime = Date.now()

  console.log(chalk.green.bold('\n═══════════════════════════════════════════════'))
  console.log(chalk.green.bold('  Houston Local Producer Research Engine v1.0'))
  console.log(chalk.green.bold('═══════════════════════════════════════════════\n'))

  logger.init({ verbose: flags.verbose })

  const state = await loadState()
  state.startTime = state.startTime || startTime
  let records = state.records || []
  let sourcesLog = state.sourcesLog || []
  let dedupLog = []
  let geocodingLog = []
  let clusterSummary = []
  let manualTasks = []
  let totalBeforeDedup = 0

  const phases = [
    { name: 'search', run: () => require('./phases/01_search').run(records) },
    { name: 'social', run: () => require('./phases/02_social').run(records, { skipSocial: flags.skipSocial }) },
    { name: 'directories', run: () => require('./phases/03_directories').run(records) },
    { name: 'deduplicate', run: () => require('./phases/04_deduplicate').run(records) },
    { name: 'geocode', run: () => require('./phases/05_geocode').run(records) },
    { name: 'cluster', run: () => require('./phases/06_cluster').run(records) },
    { name: 'enrich', run: () => require('./phases/07_enrich').run(records) },
    { name: 'score', run: () => require('./phases/08_score').run(records) },
    { name: 'export', run: () => {
      const durationSeconds = (Date.now() - state.startTime) / 1000
      return require('./phases/09_export').run(records, {
        sourcesLog, dedupLog, geocodingLog, clusterSummary, manualTasks,
        totalBeforeDedup, durationSeconds, phasesRun: state.phasesRun,
      })
    }},
    { name: 'report', run: () => {
      const durationSeconds = (Date.now() - state.startTime) / 1000
      return require('./phases/10_report').run(records, {
        sourcesLog, dedupLog, geocodingLog, clusterSummary, manualTasks,
        totalBeforeDedup, durationSeconds, phasesRun: state.phasesRun,
      })
    }},
  ]

  // Determine which phases to run
  let phasesToRun
  if (flags.exportOnly) {
    // Load records from existing JSON if available
    const jsonPath = path.join(__dirname, '..', 'output', '01_master', 'master_producers.json')
    if (await fs.pathExists(jsonPath)) {
      records = await fs.readJson(jsonPath)
      console.log(chalk.cyan(`Loaded ${records.length} records from existing master JSON`))
    }
    phasesToRun = phases.filter((p) => p.name === 'export' || p.name === 'report')
  } else if (flags.phase) {
    phasesToRun = phases.filter((p) => p.name === flags.phase)
    if (phasesToRun.length === 0) {
      console.log(chalk.red(`Unknown phase: ${flags.phase}`))
      console.log(chalk.gray(`Available: ${phases.map((p) => p.name).join(', ')}`))
      process.exit(1)
    }
  } else {
    // Full pipeline — skip already completed phases if resuming
    const startIdx = flags.resume && state.lastCompletedPhase
      ? phases.findIndex((p) => p.name === state.lastCompletedPhase) + 1
      : 0
    phasesToRun = phases.slice(startIdx)
  }

  // Run phases
  for (const phase of phasesToRun) {
    try {
      const result = await phase.run()

      if (result) {
        if (result.records) records = result.records
        if (result.sourcesLog) sourcesLog = [...sourcesLog, ...result.sourcesLog]
        if (result.dedupLog) {
          dedupLog = result.dedupLog
          totalBeforeDedup = state.totalBeforeDedup || records.length + dedupLog.length
        }
        if (result.geocodingLog) geocodingLog = result.geocodingLog
        if (result.clusterSummary) clusterSummary = result.clusterSummary
        if (result.manualTasks) manualTasks = result.manualTasks
      }

      state.records = records
      state.sourcesLog = sourcesLog
      state.lastCompletedPhase = phase.name
      state.totalBeforeDedup = totalBeforeDedup
      state.phasesRun = [...(state.phasesRun || []), phase.name]
      await saveState(state)
    } catch (err) {
      logger.error(phase.name, `Phase failed: ${err.message}`)
      console.error(chalk.red(`\nPhase "${phase.name}" failed:`), err.message)
      if (flags.verbose) console.error(err.stack)
      console.log(chalk.yellow(`State saved. Resume with: node src/index.js --full --resume`))
      await saveState(state)
      process.exit(1)
    }
  }

  // Final summary
  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log(chalk.green.bold('\n═══════════════════════════════════════════════'))
  console.log(chalk.green.bold('  Research Complete'))
  console.log(chalk.green.bold('═══════════════════════════════════════════════'))
  console.log(chalk.white(`  Total producers: ${chalk.cyan(records.length)}`))
  console.log(chalk.white(`  Duration: ${chalk.cyan(duration + 's')}`))
  console.log(chalk.white(`  Output: ${chalk.cyan(path.join(__dirname, '..', 'output'))}`))
  console.log()
}

main().catch((err) => {
  console.error(chalk.red('Fatal error:'), err)
  process.exit(1)
})
