function hexToArgb(hex) {
  return 'FF' + hex.replace('#', '')
}

function applyHeaderStyle(ws, range) {
  if (!ws['!cols']) ws['!cols'] = []
  // Header style will be applied via cell styling
}

function setCellStyle(cell, opts = {}) {
  if (!cell) return
  cell.s = cell.s || {}
  if (opts.fill) {
    cell.s.fill = { fgColor: { rgb: hexToArgb(opts.fill) }, patternType: 'solid' }
  }
  if (opts.font) {
    cell.s.font = opts.font
  }
  if (opts.bold) {
    cell.s.font = { ...(cell.s.font || {}), bold: true }
  }
  if (opts.fontColor) {
    cell.s.font = { ...(cell.s.font || {}), color: { rgb: hexToArgb(opts.fontColor) } }
  }
}

function setColumnWidths(ws, widths) {
  ws['!cols'] = widths.map((w) => ({ wch: w }))
}

function freezeRow(ws, row) {
  ws['!freeze'] = { xSplit: 0, ySplit: row, topLeftCell: `A${row + 1}` }
}

module.exports = { setCellStyle, setColumnWidths, freezeRow, hexToArgb }
