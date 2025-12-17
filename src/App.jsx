import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { fetchOverdoseCsvRows, OVERDOSE_CSV_URL } from './lib/fetchOverdoseCsv.js'
import { buildOverdoseTimeSeries } from './lib/transformOverdoseData.js'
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
        <h1 className="heroTitle">Provisional drug overdose deaths</h1>
      </header>

      <main className="content">
        <section className="surface">
          {status === 'loading' && <p className="statusLine">Loading dataset…</p>}

          {status === 'error' && (
            <div className="errorBox">
              <p className="errorTitle">Failed to load dataset</p>
              <p className="errorBody">{error}</p>
            </div>
          )}

          {status === 'success' && transformed && (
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

          {status === 'success' && !transformed && (
            <p className="statusLine">No chart data available.</p>
          )}
        </section>

        <VotePanel />

        <section className="surface">
          <div className="surfaceHeader">
            <h2 className="surfaceTitle">About this dashboard</h2>
          </div>
          <div className="heroBadge">Public health data dashboard</div>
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
        </section>

        <section className="surface">
          <div className="surfaceHeader">
            <h2 className="surfaceTitle">Statement of Intent</h2>
            <p className="surfaceSubtitle">
              Why this data matters, and the policy action I’m asking you to support.
            </p>
          </div>

          <p className="heroSubtitle" style={{ marginTop: 0 }}>
            The charts on this page show <strong>12-month-ending provisional overdose deaths</strong>{' '}
            in the United States, segmented by drug. These are real lives lost—intentional or not—and
            they reflect a public health and public safety crisis that demands decisive action.
          </p>

          <p className="heroSubtitle">
            As a public official, my stance is clear: <strong>these drugs should be completely banned for recreational use</strong>.
            The death toll shown here is unacceptable, and access—legal or illegal—drives harm, addiction,
            and preventable loss.
          </p>

          <p className="heroSubtitle">
            I am proposing a plan for a <strong>large government investigation and targeted seizure effort</strong>{' '}
            focused on major underground manufacturing and trafficking operations, including cartels and
            large-scale distribution networks. This includes stronger interdiction, coordinated enforcement,
            and sustained disruption of supply chains that profit from addiction and death.
          </p>

          <p className="heroSubtitle">
            I am asking voters to support using <strong>tax dollars</strong> for this effort because the cost of inaction is far
            greater—measured in deaths, long-term health impacts, and community destabilization.
          </p>

          <p className="heroSubtitle">
            If you agree that these substances should not be easily accessible, please vote <strong>Support</strong> above to back
            this policy direction.
          </p>
        </section>
      </main>
    </div>
  )
}

export default App
