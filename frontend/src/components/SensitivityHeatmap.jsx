import { useState } from 'react'

function heatColor(val, min, max) {
  if (val === 0) return { bg: 'rgba(255,255,255,0.05)', text: 'rgba(255,255,255,0.35)' }
  if (val > 0) {
    const t = Math.min(val / Math.max(max, 0.01), 1)
    const alpha = 0.15 + t * 0.55
    return { bg: `rgba(74,184,122,${alpha})`, text: t > 0.4 ? '#fff' : '#4AB87A' }
  } else {
    const t = Math.min(Math.abs(val) / Math.max(Math.abs(min), 0.01), 1)
    const alpha = 0.15 + t * 0.55
    return { bg: `rgba(224,85,85,${alpha})`, text: t > 0.4 ? '#fff' : '#E05555' }
  }
}

function HeatTable({ data, rowLabel, colLabel, rowVals, colVals, fmtRow, fmtCol }) {
  if (!data) return <div className="empty">Loading…</div>
  const allVals = data.matrix.flatMap(r => r.values)
  const minV = Math.min(...allVals)
  const maxV = Math.max(...allVals)

  return (
    <div className="heatmap-table-wrap">
      <table className="heatmap-table">
        <thead>
          <tr>
            <th className="hmap-col-header" style={{ minWidth: 110 }}>{rowLabel} ↓ / {colLabel} →</th>
            {colVals.map(v => <th key={v}>{fmtCol(v)}</th>)}
          </tr>
        </thead>
        <tbody>
          {data.matrix.map((row, ri) => (
            <tr key={ri}>
              <td className="hmap-col-header">{fmtRow(row[rowVals])}</td>
              {row.values.map((val, ci) => {
                const { bg, text } = heatColor(val, minV, maxV)
                return (
                  <td key={ci} style={{ background: bg, color: text }} title={`${fmtRow(row[rowVals])} / ${fmtCol(colVals[ci])} → ₹${val} Cr`}>
                    {val > 0 ? `+${val}` : val}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="heatmap-legend">
        <span>₹{minV.toFixed(2)} Cr</span>
        <div className="heatmap-legend-bar" />
        <span>₹{maxV.toFixed(2)} Cr</span>
        <span style={{ marginLeft: 12, color: 'var(--text-4)' }}>Values = incremental net profit (₹ Cr) vs base</span>
      </div>
    </div>
  )
}

export default function SensitivityHeatmap({ aovData, freqData }) {
  const [active, setActive] = useState('aov')

  return (
    <>
      <div className="heatmap-tabs">
        <button className={`heatmap-tab${active==='aov'?' active':''}`} onClick={() => setActive('aov')}>
          AOV Lever — AOV delta vs conversion loss
        </button>
        <button className={`heatmap-tab${active==='freq'?' active':''}`} onClick={() => setActive('freq')}>
          Frequency Lever — freq delta vs cashback rate
        </button>
      </div>

      {active === 'aov' && aovData && (
        <>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 12, lineHeight: 1.6 }}>
            Each cell = incremental net profit vs base when AOV increases by the row % and conversion drops by the column %. <strong style={{color:'var(--amber)'}}>Amber column (13%) = breakeven</strong> — the recommendation holds as long as conversion loss stays left of this column.
          </p>
          <HeatTable
            data={aovData}
            rowLabel="AOV delta"
            colLabel="Conv loss"
            rowVals="aov_delta"
            colVals={aovData.conv_losses}
            fmtRow={v => `+${Math.round(v*100)}%`}
            fmtCol={v => `${Math.round(v*100)}%`}
          />
        </>
      )}

      {active === 'freq' && freqData && (
        <>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 12, lineHeight: 1.6 }}>
            Each cell = incremental net gain vs base when frequency increases by the row % and cashback rate is the column %. <strong style={{color:'var(--red)'}}>At gross margin = 5%, cashback &gt;5% destroys all incremental margin.</strong>
          </p>
          <HeatTable
            data={freqData}
            rowLabel="Freq delta"
            colLabel="Cashback"
            rowVals="freq_delta"
            colVals={freqData.cashback_rates}
            fmtRow={v => `+${Math.round(v*100)}%`}
            fmtCol={v => `${Math.round(v*100)}%`}
          />
        </>
      )}
    </>
  )
}
