export const OVERDOSE_CSV_URL =
  'https://data.cdc.gov/api/views/8hzs-zshh/rows.csv?accessType=DOWNLOAD'

function parseCsv(text) {
  // Minimal RFC4180-style CSV parser: supports quoted fields, commas/newlines in quotes.
  // Returns array of rows, each row is an array of fields.
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  // Normalize newlines. Keep as \n only.
  const s = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  for (let i = 0; i < s.length; i++) {
    const ch = s[i]

    if (inQuotes) {
      if (ch === '"') {
        const next = s[i + 1]
        if (next === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
      continue
    }

    if (ch === ',') {
      row.push(field)
      field = ''
      continue
    }

    if (ch === '\n') {
      row.push(field)
      field = ''
      // Avoid pushing a trailing empty row if the file ends with a newline
      if (row.length > 1 || (row.length === 1 && row[0] !== '')) {
        rows.push(row)
      }
      row = []
      continue
    }

    field += ch
  }

  // Flush last field/row if file didn't end with newline
  if (inQuotes) {
    throw new Error('Malformed CSV: unmatched quote')
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.length > 1 || (row.length === 1 && row[0] !== '')) {
      rows.push(row)
    }
  }

  return rows
}

function toNumberOrNull(v) {
  if (v == null) return null
  const trimmed = String(v).trim()
  if (trimmed === '') return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : null
}

function normalizeHeader(h) {
  return String(h ?? '')
    .trim()
    .toLowerCase()
}

export async function fetchOverdoseCsvRows({ signal } = {}) {
  const res = await fetch(OVERDOSE_CSV_URL, { signal })
  if (!res.ok) {
    throw new Error(`CSV fetch failed: ${res.status} ${res.statusText}`)
  }

  const text = await res.text()
  const table = parseCsv(text)
  if (table.length === 0) return []

  const headers = table[0].map(normalizeHeader)
  const dataRows = table.slice(1)

  return dataRows
    .filter((r) => r.some((cell) => String(cell ?? '').trim() !== ''))
    .map((r) => {
      const obj = {}
      for (let i = 0; i < headers.length; i++) {
        obj[headers[i]] = r[i] ?? ''
      }

      // Coerce known numeric fields
      obj.death_year = toNumberOrNull(obj.death_year)
      obj.death_month = toNumberOrNull(obj.death_month)
      obj.drug_overdose_deaths = toNumberOrNull(obj.drug_overdose_deaths)

      return obj
    })
}


