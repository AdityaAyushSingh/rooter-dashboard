import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import InputPanel from './components/InputPanel'
import KPICards from './components/KPICards'
import ScenarioTable from './components/ScenarioTable'
import ScenarioChart from './components/ScenarioChart'
import SensitivityHeatmap from './components/SensitivityHeatmap'
import InsightsPanel from './components/InsightsPanel'
import StressTestChart from './components/StressTestChart'

const DEFAULTS = { mau: 1000000, base_freq: 1.6, base_aov: 1500, gm_pct: 5, np_pct: 3, freq_delta: 10, aov_delta: 10, conv_loss: 5, cashback_rate: 5 }

function toApi(inp) {
  return { ...inp, gm_pct: inp.gm_pct/100, np_pct: inp.np_pct/100, freq_delta: inp.freq_delta/100, aov_delta: inp.aov_delta/100, conv_loss: inp.conv_loss/100, cashback_rate: inp.cashback_rate/100 }
}

export default function App() {
  const [inputs, setInputs] = useState(DEFAULTS)
  const [results, setResults] = useState(null)
  const [sensitivity, setSensitivity] = useState({ aov: null, freq: null })
  const [stressTest, setStressTest] = useState(null)
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('scenarios')

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const api = toApi(inputs)
    try {
      const [r1, r2, r3, r4, r5] = await Promise.all([
        axios.post('/api/calculate', api),
        axios.post('/api/sensitivity/aov', api),
        axios.post('/api/sensitivity/freq', api),
        axios.post('/api/stress-test', api),
        axios.post('/api/insights', api),
      ])
      setResults(r1.data)
      setSensitivity({ aov: r2.data, freq: r3.data })
      setStressTest(r4.data)
      setInsights(r5.data.insights)
    } catch (err) {
      console.error('API error:', err.message)
    }
    setLoading(false)
  }, [inputs])

  useEffect(() => {
    const t = setTimeout(fetchAll, 350)
    return () => clearTimeout(t)
  }, [fetchAll])

  const handleDownload = () => {
    const p = new URLSearchParams(toApi(inputs)).toString()
    window.open(`/api/download?${p}`)
  }

  const handleReset = () => setInputs(DEFAULTS)

  return (
    <div className="app">
      {loading && <div className="loading-bar" />}

      <header className="header">
        <div className="header-brand">
          <div>
            <div className="brand-name">rooter</div>
            <div className="brand-sub">Growth Model · Part A</div>
          </div>
          <span className="header-badge">Q1 — Profit Impact Simulator</span>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={handleReset}>Reset inputs</button>
          <button className="btn btn-gold" onClick={handleDownload}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 2v8m0 0L5 7m3 3l3-3M2 12h12"/></svg>
            Export CSV
          </button>
        </div>
      </header>

      <div className="body">
        <aside className="sidebar">
          <InputPanel inputs={inputs} onChange={setInputs} />
        </aside>

        <main className="main">
          {results && <KPICards base={results.base} scenarios={results.scenarios} />}
          {insights.length > 0 && <InsightsPanel insights={insights} />}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div className="tab-bar">
              {[['scenarios','Scenario Analysis'],['sensitivity','Sensitivity'],['stress','Stress Test']].map(([id,label]) => (
                <button key={id} className={`tab-btn${tab===id?' active':''}`} onClick={() => setTab(id)}>{label}</button>
              ))}
            </div>
            {tab === 'scenarios' && (
              <button className="btn btn-outline-gold" onClick={handleDownload}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:13,height:13}}><path d="M8 2v8m0 0L5 7m3 3l3-3M2 12h12"/></svg>
                Download Table
              </button>
            )}
          </div>

          {tab === 'scenarios' && results && (
            <>
              <div className="section-card">
                <div className="section-header">
                  <span className="section-title">Net Gain by Scenario (₹ Cr)</span>
                  <span style={{fontSize:11,color:'var(--text-3)'}}>Incremental net profit vs base — zero means no promo spend required</span>
                </div>
                <div className="chart-wrap">
                  <ScenarioChart scenarios={results.scenarios} />
                </div>
              </div>
              <div className="section-card">
                <ScenarioTable scenarios={results.scenarios} />
              </div>
            </>
          )}

          {tab === 'sensitivity' && (
            <div className="section-card">
              <div className="section-header">
                <span className="section-title">Sensitivity Analysis</span>
                <span style={{fontSize:11,color:'var(--text-3)'}}>Incremental net profit (₹ Cr) — green = profitable, red = value-destroying</span>
              </div>
              <div className="heatmap-wrap">
                <SensitivityHeatmap aovData={sensitivity.aov} freqData={sensitivity.freq} />
              </div>
            </div>
          )}

          {tab === 'stress' && stressTest && (
            <div className="section-card">
              <div className="section-header">
                <span className="section-title">Stress Test — Conversion Loss Sensitivity</span>
                {stressTest.breakeven_pct != null && (
                  <span className="breakeven-badge">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:13,height:13}}><circle cx="8" cy="8" r="6"/><path d="M8 5v4M8 11v.5"/></svg>
                    Breakeven at {stressTest.breakeven_pct}% conversion loss
                  </span>
                )}
              </div>
              <div className="stress-wrap">
                <StressTestChart data={stressTest} aovDelta={inputs.aov_delta} />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
