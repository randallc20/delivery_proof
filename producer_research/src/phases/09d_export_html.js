const fs = require('fs-extra')
const path = require('path')

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'output')

async function run(records, context) {
  const dataJson = JSON.stringify(records)

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Houston Local Producer Database</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; color: #333; }
.header { background: #1B4332; color: white; padding: 20px 24px; }
.header h1 { font-size: 22px; font-weight: 600; }
.header p { font-size: 13px; opacity: 0.8; margin-top: 4px; }
.controls { background: white; padding: 16px 24px; border-bottom: 1px solid #ddd; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; position: sticky; top: 0; z-index: 10; }
.controls input[type="text"] { flex: 1; min-width: 200px; padding: 8px 12px; border: 1px solid #ccc; border-radius: 6px; font-size: 14px; }
.controls select { padding: 8px 10px; border: 1px solid #ccc; border-radius: 6px; font-size: 13px; background: white; }
.controls label { font-size: 13px; display: flex; align-items: center; gap: 4px; cursor: pointer; }
.controls input[type="checkbox"] { cursor: pointer; }
.stats-bar { background: #e8f5e9; padding: 10px 24px; font-size: 13px; color: #1B4332; font-weight: 500; display: flex; gap: 20px; flex-wrap: wrap; }
.stats-bar span { white-space: nowrap; }
.btn { padding: 8px 16px; background: #1B4332; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; }
.btn:hover { background: #2d6a4f; }
table { width: 100%; border-collapse: collapse; background: white; font-size: 13px; }
th { background: #1B4332; color: white; padding: 10px 8px; text-align: left; font-weight: 500; position: sticky; top: 60px; z-index: 5; cursor: pointer; user-select: none; white-space: nowrap; }
th:hover { background: #2d6a4f; }
th .sort-arrow { margin-left: 4px; opacity: 0.5; }
td { padding: 8px; border-bottom: 1px solid #eee; vertical-align: top; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
tr:hover { background: #f0faf4; }
tr.priority-high { border-left: 3px solid #4CAF50; }
tr.priority-medium { border-left: 3px solid #F5A623; }
tr.priority-partnership { border-left: 3px solid #9333ea; }
tr.priority-low { border-left: 3px solid #ccc; }
tr.needs-review { border-left: 3px solid #E05C5C; }
.detail-row { display: none; }
.detail-row.open { display: table-row; }
.detail-row td { padding: 16px 24px; background: #fafafa; white-space: normal; }
.detail-card { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; }
.detail-card .field { font-size: 12px; }
.detail-card .field-label { font-weight: 600; color: #666; text-transform: uppercase; font-size: 10px; letter-spacing: 0.5px; }
.detail-card .field-value { color: #333; }
.priority-badge { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.badge-high { background: #e6f4ea; color: #1B4332; }
.badge-medium { background: #fef3c7; color: #92400e; }
.badge-partnership { background: #f3e8ff; color: #6b21a8; }
.badge-low { background: #f3f4f6; color: #6b7280; }
a { color: #1B4332; }
.empty { text-align: center; padding: 60px; color: #999; }
@media (max-width: 768px) {
  .controls { flex-direction: column; }
  .controls input[type="text"] { min-width: 100%; }
  .detail-card { grid-template-columns: 1fr; }
  td, th { padding: 6px 4px; font-size: 12px; }
}
</style>
</head>
<body>
<div class="header">
  <h1>Houston Local Producer Database</h1>
  <p>Generated: ${new Date().toISOString().split('T')[0]} | ${records.length} producers</p>
</div>

<div class="controls">
  <input type="text" id="search" placeholder="Search business name, city, products, description...">
  <select id="zoneFilter">
    <option value="">All Zones</option>
    <option value="1">Zone 1 - Houston Metro</option>
    <option value="2">Zone 2 - Near Suburbs</option>
    <option value="3">Zone 3 - Extended Metro</option>
    <option value="4">Zone 4 - Day Trip</option>
    <option value="5">Zone 5 - Outer Range</option>
    <option value="6">Zone 6 - Out of Range</option>
  </select>
  <select id="categoryFilter">
    <option value="">All Categories</option>
  </select>
  <select id="priorityFilter">
    <option value="">All Priorities</option>
    <option value="high">High</option>
    <option value="medium">Medium</option>
    <option value="partnership">Partnership</option>
    <option value="low">Low</option>
  </select>
  <select id="clusterFilter">
    <option value="">All Clusters</option>
  </select>
  <label><input type="checkbox" id="hasPhone"> Has Phone</label>
  <label><input type="checkbox" id="hasIG"> Has Instagram</label>
  <label><input type="checkbox" id="hasWeb"> Has Website</label>
  <button class="btn" onclick="downloadCsv()">Download Filtered CSV</button>
</div>

<div class="stats-bar" id="statsBar"></div>

<table id="producerTable">
  <thead>
    <tr>
      <th data-col="business_name">Name <span class="sort-arrow">&#9650;</span></th>
      <th data-col="primary_category">Category</th>
      <th data-col="address_city">City</th>
      <th data-col="zone">Zone</th>
      <th data-col="cluster">Cluster</th>
      <th data-col="distance_from_houston_miles">Dist (mi)</th>
      <th data-col="outreach_priority">Priority</th>
      <th data-col="phone">Phone</th>
      <th data-col="instagram_handle">Instagram</th>
      <th data-col="website">Website</th>
    </tr>
  </thead>
  <tbody id="tableBody"></tbody>
</table>

<script>
const DATA = ${dataJson};

let filtered = [...DATA];
let sortCol = 'business_name';
let sortAsc = true;

// Populate filter dropdowns
const cats = [...new Set(DATA.map(r => r.primary_category).filter(Boolean))].sort();
const catSel = document.getElementById('categoryFilter');
cats.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; catSel.appendChild(o); });

const clusters = [...new Set(DATA.map(r => r.cluster).filter(Boolean))].sort();
const cluSel = document.getElementById('clusterFilter');
clusters.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; cluSel.appendChild(o); });

function applyFilters() {
  const search = document.getElementById('search').value.toLowerCase();
  const zone = document.getElementById('zoneFilter').value;
  const cat = document.getElementById('categoryFilter').value;
  const pri = document.getElementById('priorityFilter').value;
  const cluster = document.getElementById('clusterFilter').value;
  const hasPhone = document.getElementById('hasPhone').checked;
  const hasIG = document.getElementById('hasIG').checked;
  const hasWeb = document.getElementById('hasWeb').checked;

  filtered = DATA.filter(r => {
    if (search && !((r.business_name||'').toLowerCase().includes(search) ||
        (r.address_city||'').toLowerCase().includes(search) ||
        (r.products||[]).join(' ').toLowerCase().includes(search) ||
        (r.description||'').toLowerCase().includes(search))) return false;
    if (zone && String(r.zone) !== zone) return false;
    if (cat && r.primary_category !== cat) return false;
    if (pri && r.outreach_priority !== pri) return false;
    if (cluster && r.cluster !== cluster) return false;
    if (hasPhone && !r.phone) return false;
    if (hasIG && !r.instagram_handle) return false;
    if (hasWeb && !r.website) return false;
    return true;
  });

  sortData();
  render();
}

function sortData() {
  filtered.sort((a, b) => {
    let va = a[sortCol], vb = b[sortCol];
    if (va == null) va = '';
    if (vb == null) vb = '';
    if (typeof va === 'number' && typeof vb === 'number') return sortAsc ? va - vb : vb - va;
    return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });
}

function badgeClass(p) {
  return { high: 'badge-high', medium: 'badge-medium', partnership: 'badge-partnership', low: 'badge-low' }[p] || 'badge-low';
}

function esc(s) { if (!s) return ''; const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

function render() {
  const tbody = document.getElementById('tableBody');
  const stats = document.getElementById('statsBar');

  const high = filtered.filter(r => r.outreach_priority === 'high').length;
  const med = filtered.filter(r => r.outreach_priority === 'medium').length;
  const part = filtered.filter(r => r.outreach_priority === 'partnership').length;
  stats.innerHTML = '<span>Showing ' + filtered.length + ' of ' + DATA.length + ' producers</span>' +
    '<span>High: ' + high + '</span><span>Medium: ' + med + '</span><span>Partnership: ' + part + '</span>' +
    '<span>With Phone: ' + filtered.filter(r=>r.phone).length + '</span>' +
    '<span>With Email: ' + filtered.filter(r=>r.email).length + '</span>';

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" class="empty">No producers match your filters.</td></tr>';
    return;
  }

  let html = '';
  filtered.forEach((r, i) => {
    const pClass = r.outreach_priority === 'partnership' ? 'priority-partnership' :
                   r.status === 'needs_review' ? 'needs-review' :
                   'priority-' + (r.outreach_priority || 'low');
    html += '<tr class="' + pClass + '" onclick="toggleDetail(' + i + ')" style="cursor:pointer">' +
      '<td>' + esc(r.business_name) + '</td>' +
      '<td>' + esc(r.primary_category) + '</td>' +
      '<td>' + esc(r.address_city) + '</td>' +
      '<td>' + (r.zone || '') + '</td>' +
      '<td>' + esc(r.cluster) + '</td>' +
      '<td>' + (r.distance_from_houston_miles ? r.distance_from_houston_miles.toFixed(1) : '') + '</td>' +
      '<td><span class="priority-badge ' + badgeClass(r.outreach_priority) + '">' + (r.outreach_priority || '') + '</span></td>' +
      '<td>' + esc(r.phone) + '</td>' +
      '<td>' + esc(r.instagram_handle) + '</td>' +
      '<td>' + (r.website ? '<a href="' + esc(r.website) + '" target="_blank" onclick="event.stopPropagation()">Link</a>' : '') + '</td>' +
      '</tr>';
    html += '<tr class="detail-row" id="detail-' + i + '"><td colspan="10"><div class="detail-card">';
    const fields = [
      ['Business Name', r.business_name], ['Operator', [r.operator_first_name,r.operator_last_name].filter(Boolean).join(' ')],
      ['Categories', (r.categories||[]).join(', ')], ['Products', (r.products||[]).join(', ')],
      ['Description', r.description], ['Address', [r.address_street, r.address_city, r.address_state, r.address_zip].filter(Boolean).join(', ')],
      ['County', r.county], ['Zone', r.zone + ' - ' + (r.zone?['','Houston Metro','Near Suburbs','Extended Metro','Day Trip','Outer','Out of Range'][r.zone]:'')],
      ['Cluster', r.cluster], ['Distance', r.distance_from_houston_miles ? r.distance_from_houston_miles.toFixed(1) + ' mi' : ''],
      ['Drive Time', r.drive_time_estimate_hours ? r.drive_time_estimate_hours.toFixed(1) + ' hrs' : ''],
      ['Phone', r.phone], ['Email', r.email], ['Website', r.website],
      ['Instagram', r.instagram_handle], ['Facebook', r.facebook_page],
      ['Markets', (r.sells_at_markets||[]).join(', ')], ['Certifications', (r.certifications||[]).join(', ')],
      ['Production Method', r.production_method], ['Scale', r.scale],
      ['Sells Online', r.sells_online], ['CSA Available', r.csa_available],
      ['Regulatory Note', r.regulatory_note], ['Outreach Notes', r.outreach_notes],
      ['Sources', (r.source||[]).join(', ')], ['Date Added', r.date_added ? r.date_added.split('T')[0] : ''],
    ];
    fields.forEach(([label, val]) => {
      if (val) html += '<div class="field"><div class="field-label">' + label + '</div><div class="field-value">' + esc(String(val)) + '</div></div>';
    });
    html += '</div></td></tr>';
  });
  tbody.innerHTML = html;
}

function toggleDetail(i) {
  const el = document.getElementById('detail-' + i);
  if (el) el.classList.toggle('open');
}

// Sorting
document.querySelectorAll('th[data-col]').forEach(th => {
  th.addEventListener('click', () => {
    const col = th.dataset.col;
    if (sortCol === col) sortAsc = !sortAsc;
    else { sortCol = col; sortAsc = true; }
    sortData();
    render();
  });
});

// Filter listeners
['search'].forEach(id => document.getElementById(id).addEventListener('input', applyFilters));
['zoneFilter','categoryFilter','priorityFilter','clusterFilter'].forEach(id => document.getElementById(id).addEventListener('change', applyFilters));
['hasPhone','hasIG','hasWeb'].forEach(id => document.getElementById(id).addEventListener('change', applyFilters));

function downloadCsv() {
  const headers = ['Business Name','Category','City','Zone','Cluster','Distance','Priority','Phone','Email','Instagram','Website','Description'];
  const rows = filtered.map(r => [
    r.business_name, r.primary_category, r.address_city, r.zone, r.cluster,
    r.distance_from_houston_miles ? r.distance_from_houston_miles.toFixed(1) : '',
    r.outreach_priority, r.phone, r.email, r.instagram_handle, r.website, r.description
  ]);
  const esc = v => { v = String(v||''); return v.includes(',') || v.includes('"') ? '"'+v.replace(/"/g,'""')+'"' : v; };
  const csv = [headers.join(','), ...rows.map(r => r.map(esc).join(','))].join('\\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'filtered_producers.csv';
  a.click();
}

// Initial render
applyFilters();
</script>
</body>
</html>`

  await fs.writeFile(path.join(OUTPUT_DIR, 'index.html'), html)
}

module.exports = { run }
