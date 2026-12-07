// Build a CSV from rows and columns ([{ key, label, value?(row) }]) and download it.
const escape = (value) => {
  const s = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(rows, columns) {
  const header = columns.map((c) => escape(c.label)).join(',')
  const lines = rows.map((row) => columns.map((c) => escape(c.value ? c.value(row) : row[c.key])).join(','))
  return [header, ...lines].join('\r\n')
}

export function downloadCsv(filename, csv) {
  // BOM so Excel opens UTF-8 (₦, accents) correctly.
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
