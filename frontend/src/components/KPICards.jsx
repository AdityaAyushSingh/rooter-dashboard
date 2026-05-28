export default function KPICards({ base, scenarios }) {
  const best = scenarios ? [...scenarios].filter(s => s.id !== 'base').sort((a,b) => b.net_gain - a.net_gain)[0] : null
  const worstPromo = scenarios ? scenarios.find(s => s.id === 'freq_cashback') : null

  const cards = [
    {
      label: 'Monthly GMV',
      value: `₹${base.revenue}`,
      unit: 'Cr',
      sub: `${(base.mau/1e6).toFixed(1)}M users × ${base.freq}x × ₹${base.aov.toLocaleString()}`,
      gold: true,
    },
    {
      label: 'Gross Profit',
      value: `₹${base.gross_profit}`,
      unit: 'Cr/mo',
      sub: `${((base.gross_profit/base.revenue)*100).toFixed(1)}% gross margin`,
      delta: null,
    },
    {
      label: 'Net Profit',
      value: `₹${base.net_profit}`,
      unit: 'Cr/mo',
      sub: `₹${(base.net_profit*12).toFixed(2)} Cr annualised`,
    },
    {
      label: 'Best Scenario Gain',
      value: best ? `₹${best.net_gain}` : '—',
      unit: 'Cr',
      sub: best ? best.label : '',
      delta: best ? { label: `+${best.uplift_pct}%`, up: best.net_gain > 0 } : null,
    },
  ]

  return (
    <div className="kpi-grid">
      {cards.map((c, i) => (
        <div className={`kpi-card${c.gold ? ' gold-accent' : ''}`} key={i}>
          <div className="kpi-label">{c.label}</div>
          <div className="kpi-value">
            {c.value}
            {c.unit && <span className="unit"> {c.unit}</span>}
          </div>
          <div className="kpi-sub">{c.sub}</div>
          {c.delta && (
            <div className={`kpi-delta ${c.delta.up ? 'up' : 'down'}`}>
              {c.delta.up ? '↑' : '↓'} {c.delta.label}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
