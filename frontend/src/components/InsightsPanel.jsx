const ICONS = {
  trophy:  '◆',
  alert:   '▲',
  chart:   '●',
  warning: '◉',
  blend:   '◈',
}

export default function InsightsPanel({ insights }) {
  if (!insights || insights.length === 0) return null
  return (
    <div className="insights-row">
      {insights.map((ins, i) => (
        <div key={i} className={`insight-card ${ins.type}`}>
          <div className="insight-icon">{ICONS[ins.icon] || '●'}</div>
          <div>
            <div className="insight-title">{ins.title}</div>
            <div className="insight-text">{ins.text}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
