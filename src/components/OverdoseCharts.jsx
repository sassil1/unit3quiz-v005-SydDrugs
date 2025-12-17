import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
  CartesianGrid,
} from 'recharts'

function buildOverviewData({ monthKeys, drugs, seriesByDrug }) {
  const base = (monthKeys ?? []).map((mk) => ({ monthKey: mk }))
  const monthIndex = new Map()
  for (let i = 0; i < base.length; i++) monthIndex.set(base[i].monthKey, i)

  for (const drug of drugs ?? []) {
    const series = seriesByDrug?.[drug] ?? []
    for (const p of series) {
      const idx = monthIndex.get(p.monthKey)
      if (idx == null) continue
      base[idx][drug] = p.deaths
    }
  }
  return base
}

function formatDeaths(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return ''
  return n.toLocaleString()
}

const COLORS = [
  '#60a5fa',
  '#34d399',
  '#fbbf24',
  '#f472b6',
  '#a78bfa',
  '#fb7185',
  '#22c55e',
  '#e879f9',
]

export function OverdoseCharts({ transformed, selectedDrug }) {
  if (!transformed) return null

  const { drugs, monthKeys, seriesByDrug } = transformed
  const showAll = selectedDrug === '__ALL__'

  const overviewData = showAll
    ? buildOverviewData({ monthKeys, drugs, seriesByDrug })
    : []

  const segmentedData = !showAll
    ? (seriesByDrug?.[selectedDrug] ?? []).map((p) => ({
        monthKey: p.monthKey,
        deaths: p.deaths,
      }))
    : []

  return (
    <div className="charts">
      {showAll && (
        <section className="chartCard">
          <header className="chartHeader">
            <h2 className="chartTitle">All drugs (monthly deaths)</h2>
            <p className="chartSubtitle">
              Each line is a drug. X-axis is month (YYYY-MM). Y-axis is deaths.
            </p>
          </header>
          <div className="chartCanvas">
            <ResponsiveContainer width="100%" height={360}>
              <LineChart data={overviewData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(15,23,42,0.10)" />
                <XAxis dataKey="monthKey" tick={{ fontSize: 12 }} minTickGap={22} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={formatDeaths} />
                <Tooltip
                  formatter={(value) => formatDeaths(value)}
                  labelFormatter={(label) => `Month: ${label}`}
                />
                <Legend />
                {drugs.map((drug, idx) => (
                  <Line
                    key={drug}
                    type="monotone"
                    dataKey={drug}
                    dot={false}
                    strokeWidth={2}
                    stroke={COLORS[idx % COLORS.length]}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {!showAll && (
        <section className="chartCard">
          <header className="chartHeader">
            <h2 className="chartTitle">{selectedDrug} (monthly deaths)</h2>
            <p className="chartSubtitle">
              X-axis is month (YYYY-MM). Y-axis is deaths. Data shown per month.
            </p>
          </header>
          <div className="chartCanvas">
            <ResponsiveContainer width="100%" height={360}>
              <LineChart data={segmentedData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(15,23,42,0.10)" />
                <XAxis dataKey="monthKey" tick={{ fontSize: 12 }} minTickGap={22} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={formatDeaths} />
                <Tooltip
                  formatter={(value) => formatDeaths(value)}
                  labelFormatter={(label) => `Month: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="deaths"
                  name="Deaths"
                  dot={false}
                  strokeWidth={3}
                  stroke="#60a5fa"
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  )
}


