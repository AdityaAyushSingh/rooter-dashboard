from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import csv, io

app = FastAPI(title="Rooter Growth Model API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class Inputs(BaseModel):
    mau: float = 1_000_000
    base_freq: float = 1.6
    base_aov: float = 1500
    gm_pct: float = 0.05
    np_pct: float = 0.03
    freq_delta: float = 0.10
    aov_delta: float = 0.10
    conv_loss: float = 0.05
    cashback_rate: float = 0.05

def cr(v): return round(v / 1e7, 3)

def build_scenario(label, sid, group, m, f, a, gm, np_m, base_np, new_f, new_a, conv=0.0, promo_rate=0.0):
    orders = m * new_f * (1 - conv)
    rev = orders * new_a
    gp = rev * gm
    np_val = rev * np_m
    promo_cost = m * f * (new_f / f - 1) * a * promo_rate if promo_rate > 0 and new_f > f else 0
    inc_np = np_val - base_np
    net_gain = inc_np - promo_cost
    uplift = round(net_gain / base_np * 100, 2) if base_np else 0
    return {
        "id": sid, "label": label, "group": group,
        "effective_freq": round(new_f * (1 - conv), 3),
        "effective_aov": round(new_a),
        "revenue": cr(rev), "gross_profit": cr(gp), "net_profit": cr(np_val),
        "promo_cost": cr(promo_cost), "incremental_np": cr(inc_np),
        "net_gain": cr(net_gain), "uplift_pct": uplift,
    }

def compute(inp: Inputs):
    m, f, a, gm, nm = inp.mau, inp.base_freq, inp.base_aov, inp.gm_pct, inp.np_pct
    fd, ad, cl, cb = inp.freq_delta, inp.aov_delta, inp.conv_loss, inp.cashback_rate
    base_np = m * f * a * nm
    kw = dict(m=m, f=f, a=a, gm=gm, np_m=nm, base_np=base_np)
    pct = lambda x: f"{round(x*100)}%"
    return {
        "base": {
            "revenue": cr(m*f*a), "gross_profit": cr(m*f*a*gm),
            "net_profit": cr(base_np), "mau": int(m), "freq": f, "aov": a,
        },
        "scenarios": [
            build_scenario("Base Case", "base", "base", **kw, new_f=f, new_a=a),
            build_scenario(f"Freq +{pct(fd)} (organic)", "freq_organic", "frequency", **kw, new_f=f*(1+fd), new_a=a),
            build_scenario(f"Freq +{pct(fd)} ({pct(cb)} cashback)", "freq_cashback", "frequency", **kw, new_f=f*(1+fd), new_a=a, promo_rate=cb),
            build_scenario(f"AOV +{pct(ad)} (no conv loss)", "aov_clean", "aov", **kw, new_f=f, new_a=a*(1+ad)),
            build_scenario(f"AOV +{pct(ad)} ({pct(cl)} conv loss)", "aov_conv", "aov", **kw, new_f=f, new_a=a*(1+ad), conv=cl),
            build_scenario(f"AOV +{pct(ad*2)} (8% conv loss)", "aov_aggr", "aov", **kw, new_f=f, new_a=a*(1+ad*2), conv=0.08),
            build_scenario(f"Hybrid (freq+{pct(fd*.5)}, AOV+{pct(ad*.8)})", "hybrid", "hybrid", **kw, new_f=f*(1+fd*0.5), new_a=a*(1+ad*0.8), conv=cl*0.4),
        ],
    }

@app.post("/api/calculate")
def calculate(inp: Inputs): return compute(inp)

@app.post("/api/sensitivity/aov")
def sensitivity_aov(inp: Inputs):
    m, f, a, nm = inp.mau, inp.base_freq, inp.base_aov, inp.np_pct
    base_np = m * f * a * nm
    aov_ds = [.05,.08,.10,.12,.15,.18,.20,.25]
    conv_ls = [.00,.02,.05,.08,.10,.13,.15]
    return {
        "aov_deltas": aov_ds, "conv_losses": conv_ls,
        "matrix": [{"aov_delta": ad, "values": [round(cr(m*f*(1-cl)*a*(1+ad)*nm - base_np), 3) for cl in conv_ls]} for ad in aov_ds],
    }

@app.post("/api/sensitivity/freq")
def sensitivity_freq(inp: Inputs):
    m, f, a, nm = inp.mau, inp.base_freq, inp.base_aov, inp.np_pct
    base_np = m * f * a * nm
    freq_ds = [.05,.08,.10,.12,.15,.20,.25,.30]
    cashbacks = [.00,.02,.03,.04,.05,.06,.08]
    return {
        "freq_deltas": freq_ds, "cashback_rates": cashbacks,
        "matrix": [{"freq_delta": fd, "values": [round(cr(m*f*fd*a*(nm - cb)), 3) for cb in cashbacks]} for fd in freq_ds],
    }

@app.post("/api/stress-test")
def stress_test(inp: Inputs):
    m, f, a, nm, ad = inp.mau, inp.base_freq, inp.base_aov, inp.np_pct, inp.aov_delta
    base_np = m * f * a * nm
    pts = [i/100 for i in range(21)]
    data = [{"conv_loss_pct": round(cl*100), "incremental_np": round(cr(m*f*(1-cl)*a*(1+ad)*nm - base_np), 3), "profitable": m*f*(1-cl)*a*(1+ad)*nm > base_np} for cl in pts]
    bev = next((round(pts[i] + (0 - (cr(m*f*(1-pts[i])*a*(1+ad)*nm-base_np))) * (pts[i+1]-pts[i]) / ((cr(m*f*(1-pts[i+1])*a*(1+ad)*nm-base_np)) - (cr(m*f*(1-pts[i])*a*(1+ad)*nm-base_np))), 4) for i in range(len(pts)-1) if (m*f*(1-pts[i])*a*(1+ad)*nm > base_np) != (m*f*(1-pts[i+1])*a*(1+ad)*nm > base_np)), None)
    return {"data": data, "breakeven_pct": round(bev*100, 1) if bev else None, "aov_delta_pct": round(ad*100)}

@app.post("/api/insights")
def insights(inp: Inputs):
    res = compute(inp)
    scens = {s["id"]: s for s in res["scenarios"]}
    base_np = res["base"]["net_profit"]
    out = []

    best = max((s for s in res["scenarios"][1:]), key=lambda s: s["net_gain"])
    out.append({"type": "success", "icon": "trophy", "title": "Best scenario",
                "text": f"{best['label']} delivers the highest net gain of ₹{best['net_gain']} Cr — a {best['uplift_pct']}% uplift on base net profit."})

    cb_s = scens.get("freq_cashback")
    if cb_s and cb_s["net_gain"] <= 0:
        out.append({"type": "danger", "icon": "alert", "title": "Margin trap — promotions are self-defeating",
                    "text": f"At {round(inp.cashback_rate*100)}% cashback on a {round(inp.gm_pct*100)}% gross margin, the frequency campaign yields ₹{cb_s['net_gain']} Cr net gain. Every promo rupee eliminates its own margin."})
    
    aov_s = scens.get("aov_conv"); freq_s = scens.get("freq_organic")
    if aov_s and freq_s:
        winner = "AOV expansion" if aov_s["net_gain"] >= freq_s["net_gain"] else "Organic frequency"
        loser_val = freq_s["net_gain"] if aov_s["net_gain"] >= freq_s["net_gain"] else aov_s["net_gain"]
        winner_val = aov_s["net_gain"] if aov_s["net_gain"] >= freq_s["net_gain"] else freq_s["net_gain"]
        out.append({"type": "info", "icon": "chart", "title": f"{winner} wins at current inputs",
                    "text": f"{winner} yields ₹{winner_val} Cr vs ₹{loser_val} Cr for the other lever — a ₹{round(winner_val-loser_val, 3)} Cr difference with zero promotional spend required for AOV."})

    if inp.gm_pct <= 0.06:
        out.append({"type": "warning", "icon": "warning", "title": "Thin margin — any promo above GM% destroys value",
                    "text": f"At {round(inp.gm_pct*100)}% gross margin, incremental profit per order is ₹{round(inp.base_aov * inp.gm_pct)}. A cashback > {round(inp.gm_pct*100)}% on that order makes net profit negative."})

    hybrid = scens.get("hybrid")
    if hybrid and best["net_gain"] > 0 and hybrid["net_gain"] >= best["net_gain"] * 0.85:
        out.append({"type": "success", "icon": "blend", "title": "Hybrid strategy within 15% of best case",
                    "text": f"Hybrid approach (₹{hybrid['net_gain']} Cr) diversifies execution risk while capturing most of the upside — a resilient choice under uncertainty."})

    return {"insights": out}

@app.get("/api/download")
def download(mau:float=1e6, base_freq:float=1.6, base_aov:float=1500, gm_pct:float=.05, np_pct:float=.03, freq_delta:float=.10, aov_delta:float=.10, conv_loss:float=.05, cashback_rate:float=.05):
    inp = Inputs(mau=mau, base_freq=base_freq, base_aov=base_aov, gm_pct=gm_pct, np_pct=np_pct, freq_delta=freq_delta, aov_delta=aov_delta, conv_loss=conv_loss, cashback_rate=cashback_rate)
    res = compute(inp)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["ROOTER SHOP — GROWTH MODEL EXPORT"]); w.writerow([])
    w.writerow(["BASE METRICS"]); [w.writerow([k,v]) for k,v in [("MAU",int(mau)),("Frequency",base_freq),("AOV (Rs.)",base_aov),("Gross Margin",f"{gm_pct*100}%"),("Net Margin",f"{np_pct*100}%")]]
    w.writerow([]); w.writerow(["SCENARIO COMPARISON"])
    w.writerow(["Scenario","Group","Eff. Freq","Eff. AOV","Revenue (Cr)","Gross Profit (Cr)","Net Profit (Cr)","Promo Cost (Cr)","Incremental NP (Cr)","Net Gain (Cr)","Uplift %"])
    for s in res["scenarios"]: w.writerow([s["label"],s["group"],s["effective_freq"],s["effective_aov"],s["revenue"],s["gross_profit"],s["net_profit"],s["promo_cost"],s["incremental_np"],s["net_gain"],f"{s['uplift_pct']}%"])
    buf.seek(0)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv", headers={"Content-Disposition":"attachment; filename=rooter_growth_model.csv"})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
