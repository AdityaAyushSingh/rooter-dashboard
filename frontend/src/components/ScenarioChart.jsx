import { useEffect, useRef } from 'react'
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const GROUP_COLORS = {
  base:      { bg: 'rgba(136,135,128,0.5)', border: '#888780' },
  frequency: { bg: 'rgba(91,155,213,0.6)',  border: '#5B9BD5' },
  aov:       { bg: 'rgba(74,184,122,0.6)',  border: '#4AB87A' },
  hybrid:    { bg: 'rgba(201,168,76,0.6)',  border: '#C9A84C' },
}

export default function ScenarioChart({ scenarios }) {
  const ref = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    if (!scenarios || !ref.current) return
    const visible = scenarios.filter(s => s.id !== 'base')
    const labels = visible.map(s => s.label.length > 22 ? s.label.slice(0, 22)+'…' : s.label)
    const data = visible.map(s => s.net_gain)
    const colors = visible.map(s => GROUP_COLORS[s.group] || GROUP_COLORS.base)

    if (chartRef.current) chartRef.current.destroy()
    chartRef.current = new Chart(ref.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Net Gain (₹ Cr)',
          data,
          backgroundColor: data.map((v, i) => v < 0 ? 'rgba(224,85,85,0.55)' : colors[i].bg),
          borderColor:     data.map((v, i) => v < 0 ? '#E05555' : colors[i].border),
          borderWidth: 1.5,
          borderRadius: 5,
          borderSkipped: false,
        }]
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
              title: (items) => scenarios.filter(s => s.id !== 'base')[items[0].dataIndex]?.label,
              label: (item) => `Net Gain: ₹${item.parsed.y} Cr`,
              afterLabel: (item) => {
                const s = scenarios.filter(s => s.id !== 'base')[item.dataIndex]
                return [`Uplift: ${s.uplift_pct}%`, `Promo cost: ₹${s.promo_cost} Cr`]
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 10 }, maxRotation: 20 },
            border: { color: 'rgba(255,255,255,0.07)' },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 10 }, callback: v => `₹${v}Cr` },
            border: { dash: [4,4], color: 'transparent' },
          }
        },
        animation: { duration: 300 },
      }
    })
    return () => { if (chartRef.current) chartRef.current.destroy() }
  }, [scenarios])

  const groups = [
    { key: 'frequency', color: '#5B9BD5', label: 'Frequency lever' },
    { key: 'aov',       color: '#4AB87A', label: 'AOV lever' },
    { key: 'hybrid',    color: '#C9A84C', label: 'Hybrid' },
    { key: 'neg',       color: '#E05555', label: 'Value-destroying' },
  ]

  return (
    <>
      <div className="chart-legend">
        {groups.map(g => (
          <div className="legend-item" key={g.key}>
            <span className="legend-dot" style={{ background: g.color }} />
            {g.label}
          </div>
        ))}
      </div>
      <div style={{ position: 'relative', height: 240 }}>
        <canvas ref={ref} role="img" aria-label="Bar chart comparing net gain across growth scenarios">Bar chart of incremental net profit by scenario.</canvas>
      </div>
    </>
  )
}
