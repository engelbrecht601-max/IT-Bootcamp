#!/usr/bin/env python3
"""Fasst die Ausgaben von usage-collect.mjs (eine JSON-Zeile je Gruppe, über die Standardeingabe) zusammen.
Der Dollarwert ist ein Vergleichswert zu API-Listenpreisen je Million Token; über ein Abo fällt er nicht an.
Preise bei Bedarf hier anpassen: Eingabe, Ausgabe, Cache schreiben (5 Minuten, 1 Stunde), Cache lesen."""
import collections
import json
import sys

PRICES = {
    "haiku-4-5": dict(i=1, o=5, w5=1.25, w1=2, r=0.10),
    "sonnet-5-5": dict(i=2, o=10, w5=2.5, w1=4, r=0.10),
    "opus-5-5": dict(i=4, o=20, w5=5, w1=8, r=0.20),
}


def price(model):
    return next((p for key, p in PRICES.items() if key in model), None)


rows, unknown = [], set()
for line in sys.stdin:
    line = line.strip()
    if not line.startswith("{"):
        continue
    d = json.loads(line)
    for key, v in d["agg"].items():
        desk, kind, agent, model, hour = key.split("|")
        if model == "<synthetic>" or desk.startswith("-"):
            continue
        p = price(model)
        if p is None:
            unknown.add(model)
        cost = 0 if p is None else (v["in"] * p["i"] + v["out"] * p["o"] + (v["cw"] - v["cw1h"]) * p["w5"] + v["cw1h"] * p["w1"] + v["cr"] * p["r"]) / 1e6
        role = "Hauptsitzung" if kind == "main" else ("Fachpersonen" if agent.startswith("persona") else agent or "sonstige")
        rows.append(dict(g=d["group"], desk=desk, role=role, model=model, hour=hour, n=v["n"], cost=cost,
                         total=v["in"] + v["out"] + v["cw"] + v["cr"], read=v["cr"], out=v["out"]))

if not rows:
    print("Keine Sitzungen an diesem Tag gefunden.")
    sys.exit(0)


def table(title, key):
    agg = collections.defaultdict(lambda: [0, 0, 0, 0.0])
    for r in rows:
        a = agg[key(r)]
        a[0] += r["total"]; a[1] += r["out"]; a[2] += r["n"]; a[3] += r["cost"]
    print(f"\n{title}")
    for k in sorted(agg, key=lambda k: -agg[k][0] if title.startswith("Je Platz") else str(k)):
        a = agg[k]
        print(f"  {str(k):34} {a[0] / 1e6:8.1f} Mio. Token · Ausgabe {a[1] / 1e6:5.2f} Mio. · {a[2]:6} Anfragen · {a[3]:7.2f} $")


total = sum(r["total"] for r in rows)
print(f"Gesamt: {total / 1e6:.1f} Mio. Token, davon {sum(r['read'] for r in rows) / 1e6:.1f} Mio. Cache-Lesen · "
      f"{sum(r['n'] for r in rows)} Anfragen · Gegenwert {sum(r['cost'] for r in rows):.2f} $ (API-Listenpreis, kein Abo-Preis)")
table("Je Gruppe", lambda r: f"Gruppe {r['g']}")
table("Je Modell", lambda r: r["model"])
table("Je Rolle", lambda r: r["role"])
table("Je Stunde (UTC)", lambda r: f"{r['hour']} Uhr")
table("Je Platz, größter Verbrauch zuerst", lambda r: f"Gruppe {r['g']} · {r['desk']}")
if unknown:
    print(f"\n! Ohne Preis gerechnet (0 $): {', '.join(sorted(unknown))}. Preise in deploy/lib/usage-report.py ergänzen.")
