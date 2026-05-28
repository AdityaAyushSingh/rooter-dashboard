# Rooter Growth Model — Interactive Simulator
## Part A: Profit Impact Model | PM Internship Assignment Q1

Full-stack interactive growth model with Python (FastAPI) backend and React frontend.

---

## Quick Start

### 1. Backend (Python)
```bash
cd rooter-app
pip install -r requirements.txt
python backend.py
# → API running at http://localhost:8000
# → Docs at http://localhost:8000/docs
```

### 2. Frontend (React + Vite)
```bash
cd rooter-app/frontend
npm install
npm run dev
# → App running at http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Features

| Feature | Description |
|---|---|
| Live sliders | Adjust all 9 model inputs — results update in 350ms |
| Scenario table | 7 scenarios with sort by any column (↑↓), group filter |
| Bar chart | Net gain comparison across all scenarios |
| Sensitivity heatmaps | 2-way tables: AOV delta × conv loss / Freq delta × cashback |
| Stress test chart | Conversion loss from 0–20% with breakeven marked |
| Auto insights | Contextual alerts generated from current inputs |
| CSV export | Downloads full scenario table with all metrics |
| Reset | One-click reset to assignment base case |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/calculate` | All 7 scenarios with full P&L |
| POST | `/api/sensitivity/aov` | 8×7 AOV sensitivity matrix |
| POST | `/api/sensitivity/freq` | 8×7 Frequency sensitivity matrix |
| POST | `/api/stress-test` | Conversion loss 0–20% data |
| POST | `/api/insights` | Auto-generated insights |
| GET  | `/api/download` | CSV export |

Swagger docs: **http://localhost:8000/docs**

---

## Design

Color palette inspired by CRED's dark gold premium aesthetic:
- Background: `#0A0A0F`  
- Cards: `#1C1C26`  
- Gold accent: `#C9A84C`  
- Success: `#4AB87A` | Danger: `#E05555` | Warning: `#F5A623`

---

## Project Structure

```
rooter-app/
├── backend.py          ← FastAPI: all calculation endpoints
├── requirements.txt
└── frontend/
    ├── package.json
    ├── vite.config.js  ← proxies /api → localhost:8000
    └── src/
        ├── App.jsx              ← layout, state, API calls
        ├── styles/global.css    ← CRED-inspired dark theme
        └── components/
            ├── InputPanel.jsx       ← sliders for all 9 inputs
            ├── KPICards.jsx         ← base metrics cards
            ├── ScenarioChart.jsx    ← bar chart (Chart.js)
            ├── ScenarioTable.jsx    ← sortable + filterable table
            ├── SensitivityHeatmap.jsx ← 2-way heatmaps
            ├── StressTestChart.jsx  ← line chart with breakeven
            └── InsightsPanel.jsx    ← auto-generated insights
```

---

*Rooter PM Internship Assignment — Question 1, Part A*
