import { useState, useMemo } from 'react'

const COLS = [
  { key: 'label',         label: 'Scenario',         align: 'left',  fmt: v => v },
  { key: 'effective_freq',label: 'Eff. Freq',         align: 'right', fmt: v => v.toFixed(2)+'x' },
  { key: 'effective_aov', label: 'Eff. AOV',          align: 'right', fmt: v => '₹'+v.toLocaleString() },
  { key: 'revenue',       label: 'Revenue (Cr)',      align: 'right', fmt: v => `₹${v}` },
  { key: 'gross_profit',  label: 'GP (Cr)',           align: 'right', fmt: v => `₹${v}` },
  { key: 'net_profit',    label: 'NP (Cr)',           align: 'right', fmt: v => `₹${v}` },
  { key: 'promo_cost',    label: 'Promo (Cr)',        align: 'right', fmt: v => v > 0 ? `-₹${v}` : '—' },
  { key: 'net_gain',      label: 'Net Gain (Cr)',     align: 'right', fmt: v => v === 0 ? '—' : (v > 0 ? `+₹${v}` : `-₹${Math.abs(v)}`) },
  { key: 'uplift_pct',    label: 'Uplift %',          align: 'right', fmt: v => v === 0 ? '—' : (v > 0 ? `+${v}%` : `${v}%`) },
]

const GROUP_COLORS = { base: 'base', frequency: 'frequency', aov: 'aov', hybrid: 'hybrid' }

export default function ScenarioTable({ scenarios }) {
  const [sortKey, setSortKey] = useState('net_gain')
  const [sortDir, setSortDir] = useState('desc')
  const [groupFilter, setGroupFilter] = useState('all')

  const handleSort = (key) => {
    if (key === 'label') return
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const bestNetGain = useMemo(() => Math.max(...scenarios.filter(s => s.id !== 'base').map(s => s.net_gain)), [scenarios])

  const sorted = useMemo(() => {
    let rows = [...scenarios]
    const base = rows.find(s => s.id === 'base')
    const rest = rows.filter(s => s.id !== 'base')
    const filtered = groupFilter === 'all' ? rest : rest.filter(s => s.group === groupFilter)
    filtered.sort((a, b) => {
      const va = a[sortKey]; const vb = b[sortKey]
      if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va)
      return sortDir === 'asc' ? va - vb : vb - va
    })
    return [base, ...filtered]
  }, [scenarios, sortKey, sortDir, groupFilter])

  const groups = ['all', 'frequency', 'aov', 'hybrid']

  return (
    <>
      <div className="section-header">
        <span className="section-title">Scenario Comparison</span>
        <div className="section-actions">
          <div style={{ display: 'flex', gap: 4 }}>
            {groups.map(g => (
              <button key={g} onClick={() => setGroupFilter(g)}
                style={{ padding: '4px 10px', fontSize: 10, borderRadius: 6, cursor: 'pointer', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', border: '1px solid', transition: 'all 0.15s',
                  background: groupFilter === g ? 'var(--gold-bg)' : 'transparent',
                  color: groupFilter === g ? 'var(--gold)' : 'var(--text-3)',
                  borderColor: groupFilter === g ? 'var(--gold-border)' : 'var(--border)' }}>
                {g}
              </button>
            ))}
          </div>
          <select className="sort-select" value={sortKey} onChange={e => setSortKey(e.target.value)}>
            {COLS.filter(c => c.key !== 'label').map(c => (
              <option key={c.key} value={c.key}>Sort: {c.label}</option>
            ))}
          </select>
          <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')}>
            {sortDir === 'desc' ? '↓ Desc' : '↑ Asc'}
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {COLS.map(col => (
                <th key={col.key} className={sortKey === col.key ? 'sorted' : ''} onClick={() => handleSort(col.key)}
                  style={{ textAlign: col.align }}>
                  {col.label}
                  {sortKey === col.key && <span className="sort-arrow">{sortDir === 'desc' ? ' ↓' : ' ↑'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => {
              if (!row) return null
              const isBase = row.id === 'base'
              const isBest = row.net_gain === bestNetGain && row.net_gain > 0
              return (
                <tr key={row.id} className={isBase ? 'base-row' : ''}>
                  {COLS.map(col => {
                    const raw = row[col.key]
                    let cls = ''
                    if (col.key === 'net_gain') cls = raw > 0 ? 'val-positive' : raw < 0 ? 'val-negative' : 'val-zero'
                    if (col.key === 'uplift_pct') cls = raw > 0 ? 'val-positive' : raw < 0 ? 'val-negative' : 'val-zero'
                    if (col.key === 'promo_cost' && raw > 0) cls = 'val-negative'
                    return (
                      <td key={col.key} className={cls} style={{ textAlign: col.align }}>
                        {col.key === 'label' ? (
                          <>
                            {col.fmt(raw)}
                            <span className={`group-badge ${GROUP_COLORS[row.group] || 'base'}`}>{row.group}</span>
                            {isBest && <span className="best-badge">best</span>}
                          </>
                        ) : col.fmt(raw)}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
