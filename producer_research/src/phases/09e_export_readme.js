const fs = require('fs-extra')
const path = require('path')
const config = require('../config')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

async function run(records, context) {
  const now = new Date().toISOString()
  const total = records.length
  const z1 = records.filter((r) => r.zone === 1).length
  const z2 = records.filter((r) => r.zone === 2).length
  const high = records.filter((r) => r.outreach_priority === 'high').length
  const hasPhone = records.filter((r) => r.phone).length
  const hasEmail = records.filter((r) => r.email).length
  const hasIG = records.filter((r) => r.instagram_handle).length
  const breweries = records.filter((r) => r.outreach_priority === 'partnership').length
  const needsReview = records.filter((r) => r.status === 'needs_review' || !r.address_city || !r.primary_category).length

  const readme = `# Houston Local Producer Master Database

**Generated:** ${now}
**Total Unique Producers:** ${total}

---

## Start Here

- **I want to make calls today** → Open \`00_START_HERE/outreach_zone1_calls.csv\` in Excel or Google Sheets. Work top to bottom. See \`HOW_TO_USE_THESE_FILES.txt\` for step-by-step instructions.
- **I want to browse the whole database** → Open \`index.html\` in any web browser. Search, filter, sort, and explore all ${total} producers interactively. Works offline.
- **I want the full Excel workbook** → Open \`01_master/master_producers.xlsx\`. Six sheets: Master List, Zone Summary, Category Summary, Cluster Map, Brewery Partners, Data Gaps.

---

## Folder Guide

| Folder | What It Contains | When to Use It |
|--------|-----------------|----------------|
| \`00_START_HERE/\` | Outreach calling sheets (Zone 1, Zone 2) and brewery partnership list | First thing every day — this is your working folder |
| \`01_master/\` | Full database in Excel, CSV, and JSON | When you need the complete dataset in any format |
| \`02_by_zone/\` | CSVs split by distance zone (1-6) | When planning outreach by geography |
| \`03_by_category/\` | CSVs split by producer category (18 files) | When recruiting a specific type of producer |
| \`04_by_cluster/\` | CSVs split by delivery cluster | When planning delivery routes or area-based outreach |
| \`05_reports/\` | Research report, source log, data quality gaps, cluster data | When presenting to partners or reviewing research quality |
| \`06_raw/\` | Dedup log, geocoding log, run metadata | For debugging or auditing data decisions |

---

## Numbers at a Glance

| Metric | Count |
|--------|-------|
| Total unique producers | ${total} |
| Zone 1 (Houston Metro, 0-25 mi) | ${z1} |
| Zone 2 (Near Suburbs, 25-50 mi) | ${z2} |
| High outreach priority | ${high} |
| Have phone number | ${hasPhone} |
| Have email address | ${hasEmail} |
| Have Instagram | ${hasIG} |
| Brewery / partnership records | ${breweries} |
| Records needing manual research | ${needsReview} |

---

## Important Notes

- **No fabricated data.** Every field is either sourced from a real website or left blank. A blank phone number means we couldn't find one — it does not mean the producer has no phone.
- **Brewery distinction.** All brewery records carry a TABC regulatory note. Breweries cannot sell at outdoor farmers markets under current Texas law. They are separated into \`brewery_partnerships.csv\` with a different outreach angle (co-marketing, not standard seller recruitment).
- **Tofu/tempeh producers.** Some records in Category 17 were found through community-based discovery and may require bilingual (Vietnamese/English) outreach. These are flagged in outreach_notes.
- **Always verify before calling.** This database was built from web research. Business details change. Confirm hours, products, and contact info before making outreach calls.

---

## Adding a Producer Manually

To add a producer you discover through networking, market visits, or referrals:

1. Open \`01_master/master_producers.csv\` in a spreadsheet
2. Add a new row at the bottom with as many fields as you can fill in
3. Set Source to "manual_entry"
4. Set Status to "unverified" until you confirm their information
5. Re-run the tool with \`--export-only\` to regenerate all output files with your additions (or just update the CSV directly)
`

  await fs.writeFile(path.join(OUTPUT_DIR, 'README.md'), readme)
}

module.exports = { run }
