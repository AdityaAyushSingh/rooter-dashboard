const fmt = (key, val) => {
  if (key === 'mau') return (val / 1e6).toFixed(1) + 'M'
  if (key === 'base_aov') return '₹' + val.toLocaleString()
  if (key === 'base_freq') return val.toFixed(1) + 'x'
  return val + '%'
}

const SECTIONS = [
  {
    label: 'Base Metrics',
    fields: [
      { key: 'mau',       label: 'Monthly Active Users', min: 500000, max: 5000000, step: 50000 },
      { key: 'base_freq', label: 'Orders / User / Month', min: 1, max: 5, step: 0.1 },
      { key: 'base_aov',  label: 'Average Order Value (₹)', min: 500, max: 5000, step: 50 },
      { key: 'gm_pct',    label: 'Gross Margin %', min: 1, max: 30, step: 0.5 },
      { key: 'np_pct',    label: 'Net Profit Margin %', min: 0.5, max: 20, step: 0.5 },
    ]
  },
  {
    label: 'Lever Assumptions',
    fields: [
      { key: 'freq_delta',    label: 'Frequency Improvement %', min: 1, max: 50, step: 1 },
      { key: 'aov_delta',     label: 'AOV Improvement %', min: 1, max: 40, step: 1 },
      { key: 'conv_loss',     label: 'AOV Conversion Loss %', min: 0, max: 25, step: 0.5 },
      { key: 'cashback_rate', label: 'Cashback Rate (Freq lever) %', min: 0, max: 15, step: 0.5 },
    ]
  }
]

export default function InputPanel({ inputs, onChange }) {
  const set = (key, val) => onChange(prev => ({ ...prev, [key]: parseFloat(val) }))

  return (
    <>
      <div className="sidebar-header">
        <div className="sidebar-title">Model Inputs</div>
      </div>
      {SECTIONS.map(section => (
        <div className="input-section" key={section.label}>
          <div className="input-section-label">{section.label}</div>
          {section.fields.map(({ key, label, min, max, step }) => (
            <div className="input-row" key={key}>
              <div className="input-label">
                <span>{label}</span>
                <span className="input-value">{fmt(key, inputs[key])}</span>
              </div>
              <input
                type="range" min={min} max={max} step={step}
                value={inputs[key]}
                onChange={e => set(key, e.target.value)}
                style={{ '--pct': `${((inputs[key] - min) / (max - min)) * 100}%` }}
              />
            </div>
          ))}
        </div>
      ))}

      <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', marginTop: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[['MAU', (inputs.mau/1e6).toFixed(1)+'M'], ['Freq', inputs.base_freq.toFixed(1)+'x'], ['AOV', '₹'+inputs.base_aov], ['NP%', inputs.np_pct+'%']].map(([l,v]) => (
            <div key={l} style={{ background: 'var(--bg-3)', borderRadius: 8, padding: '8px 10px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 9, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 3 }}>{l}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gold)' }}>{v}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
