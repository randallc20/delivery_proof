const fs = require('fs-extra')
const path = require('path')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

async function run(records, context) {
  const txt = `HOUSTON LOCAL PRODUCER DATABASE — HOW TO USE THESE FILES

STEP 1: Open outreach_zone1_calls.csv in Excel or Google Sheets.
STEP 2: Start at row 2 (the first producer). These are sorted highest priority first.
STEP 3: Call or message the producer using the phone/email/instagram in their row.
STEP 4: After the call, fill in the "Contact Attempted", "Contact Date", and "Outcome" columns.
STEP 5: When you finish all of zone 1, move to outreach_zone2_calls.csv and repeat.
STEP 6: For breweries and non-standard partners, open brewery_partnerships.csv.
         Note: breweries cannot sell at outdoor markets (TABC rules). Pitch co-marketing instead.
STEP 7: To browse the full database interactively, open index.html in any web browser.
STEP 8: To add a producer manually, see the instructions at the bottom of README.md.

Questions? The full research report is in 05_reports/research_report.md.
`

  await fs.writeFile(path.join(OUTPUT_DIR, '00_START_HERE', 'HOW_TO_USE_THESE_FILES.txt'), txt)
}

module.exports = { run }
