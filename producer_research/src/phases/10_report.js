const fs = require('fs-extra')
const path = require('path')
const config = require('../config')
const { getZoneLabel } = require('../utils/distance')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

async function run(records, context) {
  const now = new Date().toISOString()
  const total = records.length
  const z1 = records.filter((r) => r.zone === 1)
  const z2 = records.filter((r) => r.zone === 2)
  const z34 = records.filter((r) => r.zone === 3 || r.zone === 4)
  const z56 = records.filter((r) => r.zone === 5 || r.zone === 6)
  const high = records.filter((r) => r.outreach_priority === 'high')
  const medium = records.filter((r) => r.outreach_priority === 'medium')
  const partnership = records.filter((r) => r.outreach_priority === 'partnership')
  const hasPhone = records.filter((r) => r.phone)
  const hasEmail = records.filter((r) => r.email)
  const hasIG = records.filter((r) => r.instagram_handle)
  const hasWeb = records.filter((r) => r.website)
  const needsResearch = records.filter((r) => !r.address_city || !r.primary_category)

  // Category breakdown
  const catRows = config.CATEGORIES.map((cat) => {
    const catRecs = records.filter((r) => r.primary_category === cat.name)
    const count = catRecs.length
    const z12 = catRecs.filter((r) => r.zone === 1 || r.zone === 2).length
    const contactable = catRecs.filter((r) => r.phone || r.email || r.instagram_handle).length
    const pct = count > 0 ? Math.round((contactable / count) * 100) : 0
    const examples = catRecs.slice(0, 3).map((r) => r.business_name).join(', ')
    return `| ${cat.name} | ${count} | ${z12} | ${pct}% | ${examples || 'None found'} |`
  }).join('\n')

  // Zone breakdown
  const zoneRows = config.ZONES.map((z) => {
    const zRecs = records.filter((r) => r.zone === z.zone)
    const count = zRecs.length
    const pct = total > 0 ? Math.round((count / total) * 100) : 0
    const avgDist = count > 0 ? (zRecs.reduce((s, r) => s + (r.distance_from_houston_miles || 0), 0) / count).toFixed(1) : 0
    const clusters = {}
    zRecs.forEach((r) => { if (r.cluster) clusters[r.cluster] = (clusters[r.cluster] || 0) + 1 })
    const topCluster = Object.entries(clusters).sort((a, b) => b[1] - a[1])[0]
    return `| Zone ${z.zone} (${z.label}) | ${count} | ${pct}% | ${avgDist} mi | ${topCluster ? topCluster[0] : 'N/A'} |`
  }).join('\n')

  // Cluster breakdown
  const clusterCounts = {}
  records.forEach((r) => { if (r.cluster) clusterCounts[r.cluster] = (clusterCounts[r.cluster] || 0) + 1 })
  const clusterRows = Object.entries(clusterCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => {
      const members = records.filter((r) => r.cluster === name)
      const cats = {}
      members.forEach((r) => { cats[r.primary_category || 'Unknown'] = (cats[r.primary_category || 'Unknown'] || 0) + 1 })
      const topCats = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => `${c} (${n})`).join(', ')
      const contactable = members.filter((r) => r.phone || r.email || r.instagram_handle).length
      return `| ${name} | ${count} | ${topCats} | ${contactable} | TBD |`
    }).join('\n')

  // Standout producers
  const standouts = records
    .filter((r) => r.outreach_priority === 'high' && r.website && r.phone)
    .slice(0, 10)
    .map((r) => `- **${r.business_name}** (${r.address_city || 'Houston area'}) — ${r.primary_category}. ${r.description ? r.description.slice(0, 120) : 'Active producer with contact info.'}`)
    .join('\n')

  // Sources analysis
  const sourceRows = (context.sourcesLog || []).map((s) => {
    return `| ${s.source} | ${s.records_found} | ${s.records_added || s.records_found} | ${s.records_found > 0 ? 'Productive' : 'Low yield'} |`
  }).join('\n')

  // Data quality
  const fields = ['business_name', 'address_city', 'phone', 'email', 'website', 'instagram_handle',
    'primary_category', 'latitude', 'description', 'products']
  const qualityRows = fields.map((f) => {
    const populated = records.filter((r) => {
      const v = r[f]
      return v != null && v !== '' && !(Array.isArray(v) && v.length === 0)
    }).length
    const pct = total > 0 ? Math.round((populated / total) * 100) : 0
    return `| ${f} | ${pct}% |`
  }).join('\n')

  // Recommended outreach sequence
  const clustersByPriority = Object.entries(clusterCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count], i) => {
      const highCount = records.filter((r) => r.cluster === name && r.outreach_priority === 'high').length
      return `${i + 1}. **${name}** — ${count} producers, ${highCount} high priority`
    }).join('\n')

  const report = `# Houston Local Producer Research Report
Generated: ${now}
Total research runtime: ${context.durationSeconds ? Math.round(context.durationSeconds / 60) + ' minutes' : 'N/A'}
Tool version: 1.0

---

## Executive Summary

This research identified **${total} unique local producers** within approximately 150 miles of Houston, Texas. ${z1.length} producers are in Zone 1 (Houston Metro) and ${z2.length} in Zone 2 (Near Suburbs), making them the highest-priority outreach targets. ${high.length} producers are scored as high outreach priority with confirmed contact information and established presence. The founding team should begin outreach with the Zone 1 calling sheet immediately — start with the cluster that has the most high-priority producers.

---

## Numbers at a Glance

| Metric | Count |
|--------|-------|
| Total producers found (before dedup) | ${context.totalBeforeDedup || total} |
| Total unique producers (after dedup) | ${total} |
| Zone 1 (Houston Metro) | ${z1.length} |
| Zone 2 (Near Suburbs) | ${z2.length} |
| Zone 3-4 (Extended Range) | ${z34.length} |
| Zone 5-6 (Outer / Out of Range) | ${z56.length} |
| High outreach priority | ${high.length} |
| Medium outreach priority | ${medium.length} |
| Brewery / partnership records | ${partnership.length} |
| Have phone number | ${hasPhone.length} |
| Have email address | ${hasEmail.length} |
| Have Instagram | ${hasIG.length} |
| Have website | ${hasWeb.length} |
| Records needing manual research | ${needsResearch.length} |

---

## Category Breakdown

| Category | Total | Zone 1+2 | Pct Contactable | Notable Examples |
|----------|-------|----------|-----------------|------------------|
${catRows}

---

## Geographic Distribution

| Zone | Count | Pct of Total | Avg Distance | Top Cluster |
|------|-------|-------------|--------------|-------------|
${zoneRows}

---

## Top Clusters by Producer Density

| Cluster Name | Count | Top 3 Categories | Contactable Count | Recommended Outreach Day |
|-------------|-------|-------------------|-------------------|-------------------------|
${clusterRows}

---

## Standout Producers — Notable Finds

${standouts || 'No standout producers identified yet. Run enrichment phase to discover notable producers.'}

---

## Brewery and Partnership Opportunities

${partnership.length} brewery/cidery/meadery records were identified. These cannot sell at outdoor farmers markets under TABC regulations but represent strong co-marketing partners. The recommended approach is to pitch cross-promotion: featured local ingredient stories for social media, co-branded market events, and sourcing relationships with platform sellers.

${partnership.slice(0, 5).map((r) => `- **${r.business_name}** (${r.address_city || 'Houston'}) — ${r.website || 'No website'}`).join('\n')}

---

## Tofu, Tempeh, and Fermented Soy — Research Note

Category 17 covers tofu, tempeh, and fermented soy producers. Houston's large Vietnamese and broader Asian community supports several small-batch tofu operations that are often not listed in English-language directories. Records found through community-based discovery are flagged with source "community_referral" and may need bilingual outreach. Recommended next steps:
1. Search Vietnamese-language Facebook groups for "dau hu tuoi" (fresh tofu) and "dau hu Houston"
2. Visit Midtown and Bellaire-area Asian grocery stores to ask about local suppliers
3. Attend Houston Night Market events to discover unlisted artisan food producers

---

## Sources — What Worked Best

| Source Name | Records Found | Added After Dedup | Hit Rate |
|-------------|---------------|-------------------|----------|
${sourceRows || '| No source data | — | — | — |'}

---

## Sources — What Returned Little or Nothing

The following sources may require manual follow-up:
- Instagram hashtag research: automated scraping not possible, documented as manual tasks
- Facebook group research: requires manual browsing with a logged-in account
- Nextdoor: no automated access, must search manually by neighborhood
- Craigslist Farm & Garden: listings change daily, requires periodic manual checks

---

## Data Quality Assessment

| Field Name | Percent Populated |
|-----------|-------------------|
${qualityRows}

Business name coverage is near 100% as expected. Phone and email coverage varies by category — producers found through directory listings tend to have better contact data than those discovered through search results alone. Categories with the strongest data quality are typically Honey & Bee Products and Craft Breweries, as these producers tend to maintain active web presences. Artisan food makers under cottage food law often have minimal online presence.

---

## Recommended Outreach Sequence

${clustersByPriority || 'Run clustering phase to generate outreach sequence.'}

---

## Manual Research Steps Needed

1. **Instagram hashtag research** — Search all ${config.INSTAGRAM_HASHTAGS.length} documented hashtags manually. Record business names, handles, bio links, and follower counts in a spreadsheet, then merge into master database.
2. **Facebook group outreach** — Join Houston Urban Farming, Houston Beekeepers, Buy Local Houston, and related groups. Post asking for producer recommendations. Document responses.
3. **Vietnamese community tofu producers** — Search Vietnamese-language Facebook groups and visit Bellaire-area shops. Many tofu makers only advertise within their communities.
4. **Nextdoor neighborhood search** — Search for "eggs", "honey", "herbs", "produce", "tamales" in Houston neighborhoods using a Nextdoor account.
5. **Farmers market in-person visits** — Visit Houston Farmers Market (Airline Dr), Urban Harvest, Midtown, and Tomball markets on Saturday mornings. Collect business cards and ask vendors about other producers they know.
6. **Craigslist monitoring** — Check houston.craigslist.org/search/grd weekly for new farm and garden listings.
7. **Texas A&M AgriLife Extension** — Contact Harris County extension office for their list of registered small farms and community garden participants.
8. **TABC brewery verification** — Cross-reference brewery list with TABC's online permit lookup to confirm active licenses.
`

  await fs.writeFile(path.join(OUTPUT_DIR, '05_reports', 'research_report.md'), report)
}

module.exports = { run }
