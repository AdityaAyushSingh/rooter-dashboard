import { useEffect, useRef } from 'react'
import { Chart, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler } from 'chart.js'
Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler)

export default function StressTestChart({ data, aovDelta }) {
  const ref = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    if (!data || !ref.current) return
    const labels = data.data.map(d => `${d.conv_loss_pct}%`)
    const values = data.data.map(d => d.incremental_np)
    const bev = data.breakeven_pct

    const colors = values.map(v => v >= 0 ? 'rgba(74,184,122,1)' : 'rgba(224,85,85,1)')

    if (chartRef.current) chartRef.current.destroy()
    chartRef.current = new Chart(ref.current, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Incremental Net Profit (₹ Cr)',
            data: values,
            borderColor: '#C9A84C',
            borderWidth: 2,
            pointBackgroundColor: colors,
            pointBorderColor: colors,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.4,
            fill: {
              target: { value: 0 },
              above: 'rgba(74,184,122,0.1)',
              below: 'rgba(224,85,85,0.1)',
            },
          },
          {
            label: 'Breakeven (₹0)',
            data: values.map(() => 0),
            borderColor: 'rgba(255,255,255,0.18)',
            borderWidth: 1,
            borderDash: [6, 4],
            pointRadius: 0,
            fill: false,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1C1C26', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
            titleColor: '#fff', bodyColor: 'rgba(255,255,255,0.65)',
            padding: 10, cornerRadius: 8,
            callbacks: {
              title: (items) => `Conversion loss: ${labels[items[0].dataIndex]}`,
              label: (item) => item.datasetIndex === 0
                ? `Incremental NP: ₹${item.parsed.y} Cr`
                : null,
              afterLabel: (item) => {
                if (item.datasetIndex !== 0) return null
                const profitable = item.parsed.y >= 0
                return profitable ? '✓ AOV expansion is profitable' : '✗ AOV expansion destroys value'
              }
            },
            filter: item => item.datasetIndex === 0,
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 10 } },
            border: { color: 'rgba(255,255,255,0.07)' },
            title: { display: true, text: 'Conversion Loss from AOV Nudge', color: 'rgba(255,255,255,0.3)', font: { size: 10 } },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 10 }, callback: v => `₹${v}Cr` },
            border: { color: 'transparent' },
            title: { display: true, text: 'Incremental Net Profit (₹ Cr)', color: 'rgba(255,255,255,0.3)', font: { size: 10 } },
          }
        },
        animation: { duration: 350 },
      }
    })
    return () => { if (chartRef.current) chartRef.current.destroy() }
  }, [data, aovDelta])

  if (!data) return <div className="empty">No data</div>

  const profitable = data.data.filter(d => d.profitable).length
  const total = data.data.length

  return (
    <>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          { label: 'AOV Improvement', value: `+${aovDelta}%`, color: 'var(--gold)' },
          { label: 'Profitable range', value: `0–${data.breakeven_pct ?? '>20'}% conv loss`, color: 'var(--green)' },
          { label: 'Breakeven', value: data.breakeven_pct != null ? `${data.breakeven_pct}% conv loss` : 'Not reached', color: 'var(--amber)' },
          { label: 'Risk zone', value: data.breakeven_pct != null ? `>${data.breakeven_pct}% conv loss` : 'None at these inputs', color: 'var(--red)' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', flex: '1 1 140px' }}>
            <div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color }}>{value}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'relative', height: 280 }}>
        <canvas ref={ref} role="img" aria-label={`Line chart showing incremental net profit as conversion loss increases. Breakeven at ${data.breakeven_pct}% conversion loss.`}>
          Stress test: incremental NP vs conversion loss percentage.
        </canvas>
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
        {[['rgba(74,184,122,0.7)','Profitable zone'],['rgba(224,85,85,0.7)','Value-destroying zone'],['#C9A84C','Net profit curve'],['rgba(255,255,255,0.18)','Breakeven line']].map(([color,label]) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-3)' }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: color, flexShrink: 0 }} />
            {label}
          </div>
        ))}
      </div>
    </>
  )
}
