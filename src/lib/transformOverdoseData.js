export function monthKeyFromMonthEndingDate(monthEndingDate) {
  // Input is typically MM/DD/YYYY; return YYYY-MM for easy sorting/grouping.
  const s = String(monthEndingDate ?? '').trim()
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return null
  const mm = m[1].padStart(2, '0')
  const yyyy = m[3]
  return `${yyyy}-${mm}`
}

function safeTrim(v) {
  return String(v ?? '').trim()
}

function toFiniteNumber(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function buildOverdoseTimeSeries(
  rows,
  { jurisdiction = 'United States', includeAllJurisdictionsIfMissing = true } = {},
) {
  const jurisdictionSet = new Set()
  const drugSet = new Set()

  // First pass: record jurisdictions and whether default jurisdiction exists
  let hasDefaultJurisdiction = false
  for (const r of rows ?? []) {
    const j = safeTrim(r.jurisdiction_occurrence)
    if (j) jurisdictionSet.add(j)
    if (j && j === jurisdiction) hasDefaultJurisdiction = true
  }

  const shouldFilterJurisdiction =
    jurisdiction &&
    (hasDefaultJurisdiction || includeAllJurisdictionsIfMissing === false)

  // Aggregate deaths by drug + monthKey
  // seriesAgg[drug][monthKey] = sumDeaths
  const seriesAgg = Object.create(null)
  // track an example full date string for each monthKey (for labels)
  const monthKeyToLabelDate = Object.create(null)

  for (const r of rows ?? []) {
    const j = safeTrim(r.jurisdiction_occurrence)
    if (shouldFilterJurisdiction && j !== jurisdiction) continue

    const drug = safeTrim(r.drug_involved)
    const monthEndingDate = safeTrim(r.month_ending_date)
    const monthKey = monthKeyFromMonthEndingDate(monthEndingDate)
    const deaths = toFiniteNumber(r.drug_overdose_deaths)

    if (!drug || !monthKey || deaths == null) continue

    drugSet.add(drug)
    monthKeyToLabelDate[monthKey] = monthKeyToLabelDate[monthKey] || monthEndingDate

    if (!seriesAgg[drug]) seriesAgg[drug] = Object.create(null)
    seriesAgg[drug][monthKey] = (seriesAgg[drug][monthKey] ?? 0) + deaths
  }

  const monthKeys = Object.keys(monthKeyToLabelDate).sort()
  const drugs = Array.from(drugSet).sort((a, b) => a.localeCompare(b))

  // Convert to chart-friendly arrays:
  // seriesByDrug[drug] = [{ monthKey, monthEndingDate, deaths }]
  const seriesByDrug = Object.create(null)
  for (const drug of drugs) {
    const agg = seriesAgg[drug] || Object.create(null)
    seriesByDrug[drug] = monthKeys
      .filter((mk) => agg[mk] != null)
      .map((mk) => ({
        monthKey: mk,
        monthEndingDate: monthKeyToLabelDate[mk] || mk,
        deaths: agg[mk],
      }))
  }

  return {
    jurisdictionUsed: shouldFilterJurisdiction ? jurisdiction : null,
    jurisdictions: Array.from(jurisdictionSet).sort((a, b) => a.localeCompare(b)),
    drugs,
    monthKeys,
    seriesByDrug,
  }
}


