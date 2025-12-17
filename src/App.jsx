import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { fetchOverdoseCsvRows, OVERDOSE_CSV_URL } from './lib/fetchOverdoseCsv.js'
import { buildOverdoseTimeSeries, monthKeyFromMonthEndingDate } from './lib/transformOverdoseData.js'
import { DrugSelect } from './components/DrugSelect.jsx'
import { OverdoseCharts } from './components/OverdoseCharts.jsx'
import { VotePanel } from './components/VotePanel.jsx'

function App() {
  const [rows, setRows] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      setError(null)
      try {
        const loaded = await fetchOverdoseCsvRows({ signal: controller.signal })
        setRows(loaded)
        setStatus('success')
      } catch (e) {
        if (e?.name === 'AbortError') return
        setError(e instanceof Error ? e.message : String(e))
        setStatus('error')
      }
    }

    load()
    return () => controller.abort()
  }, [])

  const summary = useMemo(() => {
    if (!rows?.length) return null

    const drugs = new Set()
    let minKey = null
    let maxKey = null
    const keyToLabelDate = Object.create(null)

    for (const r of rows) {
      const drug = String(r.drug_involved ?? '').trim()
      if (drug) drugs.add(drug)

      const d = String(r.month_ending_date ?? '').trim()
      if (d) {
        const k = monthKeyFromMonthEndingDate(d)
        if (k) {
          keyToLabelDate[k] = keyToLabelDate[k] || d
          if (minKey == null || k < minKey) minKey = k
          if (maxKey == null || k > maxKey) maxKey = k
        }
      }
    }

    return {
      rowCount: rows.length,
      drugCount: drugs.size,
      minMonthEndingDate: minKey ? keyToLabelDate[minKey] || minKey : null,
      maxMonthEndingDate: maxKey ? keyToLabelDate[maxKey] || maxKey : null,
    }
  }, [rows])

  const transformed = useMemo(() => {
    if (!rows?.length) return null
    return buildOverdoseTimeSeries(rows, { jurisdiction: 'United States' })
  }, [rows])

  const [selectedDrug, setSelectedDrug] = useState('__ALL__')

  useEffect(() => {
    // If the current selection isn't in the dataset, reset it.
    if (!transformed) return
    if (selectedDrug === '__ALL__') return
    if (!transformed.drugs.includes(selectedDrug)) {
      setSelectedDrug('__ALL__')
    }
  }, [transformed, selectedDrug])

  return (
    <div className="page">
      <header className="hero">
        <div className="heroBadge">Public health data dashboard</div>
        <h1 className="heroTitle">Provisional drug overdose deaths</h1>
        <p className="heroSubtitle">
          Explore 12-month-ending provisional overdose death counts by drug over time. Use the
          filter to compare trends month-by-month.
        </p>
        <p className="heroSource">
          Source:{' '}
          <a href={OVERDOSE_CSV_URL} target="_blank" rel="noreferrer">
            CDC / Data.gov CSV
          </a>
        </p>
      </header>

      <main className="content">
        <section className="surface">
          <div className="surfaceHeader">
            <h2 className="surfaceTitle">Dataset load status</h2>
            <p className="surfaceSubtitle">This confirms the CSV was fetched and parsed correctly.</p>
          </div>

          {status === 'loading' && <p className="statusLine">Loading dataset…</p>}

          {status === 'error' && (
            <div className="errorBox">
              <p className="errorTitle">Failed to load dataset</p>
              <p className="errorBody">{error}</p>
            </div>
          )}

          {status === 'success' && summary && (
            <>
              <div className="summaryGrid">
                <div className="summaryItem">
                  <div className="summaryLabel">Rows loaded</div>
                  <div className="summaryValue">{summary.rowCount.toLocaleString()}</div>
                </div>
                <div className="summaryItem">
                  <div className="summaryLabel">Unique drugs</div>
                  <div className="summaryValue">{summary.drugCount.toLocaleString()}</div>
                </div>
                <div className="summaryItem">
                  <div className="summaryLabel">Month-ending range</div>
                  <div className="summaryValue">
                    {summary.minMonthEndingDate} → {summary.maxMonthEndingDate}
                  </div>
                </div>
              </div>

              {transformed && (
                <div className="previewBox">
                  <div className="previewTitle">Chart-ready series preview</div>
                  <div className="previewMeta">
                    Jurisdiction filter:{' '}
                    <strong>{transformed.jurisdictionUsed || 'None (all jurisdictions)'}</strong>
                    {' · '}
                    Months: <strong>{transformed.monthKeys.length.toLocaleString()}</strong>
                    {transformed.monthKeys.length > 0 && (
                      <>
                        {' '}
                        (<strong>{transformed.monthKeys[0]}</strong> →{' '}
                        <strong>{transformed.monthKeys[transformed.monthKeys.length - 1]}</strong>)
                      </>
                    )}
                    {' · '}
                    Drugs: <strong>{transformed.drugs.length.toLocaleString()}</strong>
                  </div>
                </div>
              )}

              {transformed && (
                <div className="dashSection">
                  <div className="dashControls">
                    <DrugSelect
                      drugs={transformed.drugs}
                      value={selectedDrug}
                      onChange={setSelectedDrug}
                    />
                  </div>
                  <OverdoseCharts transformed={transformed} selectedDrug={selectedDrug} />
                </div>
              )}
            </>
          )}
        </section>

        <VotePanel />
      </main>
    </div>
  )
}

export default App
