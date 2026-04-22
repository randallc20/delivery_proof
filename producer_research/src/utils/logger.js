const fs = require('fs-extra')
const path = require('path')
const chalk = require('chalk')

const LOGS_DIR = path.join(__dirname, '..', '..', 'logs')
let logFile = null
let verbose = false

function init(opts = {}) {
  verbose = opts.verbose || false
  fs.ensureDirSync(LOGS_DIR)
  const ts = new Date().toISOString().replace(/[:.]/g, '-')
  logFile = path.join(LOGS_DIR, `run_${ts}.jsonl`)
}

function write(level, phase, message, data = {}) {
  const entry = { timestamp: new Date().toISOString(), level, phase, message, ...data }
  if (logFile) {
    fs.appendFileSync(logFile, JSON.stringify(entry) + '\n')
  }
  if (verbose || level === 'error') {
    const prefix = {
      info: chalk.blue(`[${phase}]`),
      warn: chalk.yellow(`[${phase}]`),
      error: chalk.red(`[${phase}]`),
      debug: chalk.gray(`[${phase}]`),
    }[level] || chalk.white(`[${phase}]`)
    console.log(`${prefix} ${message}`)
  }
}

function info(phase, msg, data) { write('info', phase, msg, data) }
function warn(phase, msg, data) { write('warn', phase, msg, data) }
function error(phase, msg, data) { write('error', phase, msg, data) }
function debug(phase, msg, data) { write('debug', phase, msg, data) }

function phase(name, msg) {
  console.log(chalk.green.bold(`\n▶ ${name}`) + chalk.gray(` — ${msg}`))
}

function stat(label, value) {
  console.log(chalk.gray('  ') + chalk.white(label + ':') + ' ' + chalk.cyan(value))
}

module.exports = { init, info, warn, error, debug, phase, stat }
