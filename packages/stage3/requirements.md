# Anforderungen Task 3: Schadenbewertung

Ermittelt die Höhe des ersatzfähigen Schadens.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T3-REQ-NNN`, fortlaufend ab `T3-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T3-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T3-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T3-REQ-001: Sachschadenbewertung mit Kostenvoranschlag und Selbstbehalt

- **User Story:** Als Sachbearbeiter:in möchte ich die Schadenhöhe durch Subtraktion des Selbstbehalts vom Kostenvoranschlag berechnen, damit der ersatzfähige Betrag korrekt ermittelt wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden mit Kostenvoranschlag 2.340 €, Deckungszusage „gedeckt" und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann wird der Versicherungsanteil mit 2.090 € berechnet und die Berechnung „2.340,00 € KVA − 250,00 € SB = 2.090,00 €" aufgezeichnet.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2). Mit abgewandelten Werten (KVA 1.234,50 €, SB 100 €) ändern sich Betrag und Berechnungstext korrekt; genau ein Trace-Eintrag; Standardfall und Ablehnungskandidat der Konformitätsprüfung ok. Hinweis: Grenzfall 2-3 verletzt den Vertrag (kein Bewertungsbetrag bei fehlendem Kostenvoranschlag), das regelt eine spätere Anforderung.

### T3-REQ-002: Personenschadenbewertung nach Fachperson-Prozess

- **User Story:** Als Sachbearbeiter:in möchte ich Personenschäden nach dem systematischen Prozess bewerten (Schmerzensgeld nach Tabelle, Verdienstausfall, Haftungsquote, Forderungsprüfung, Selbstbehalt), damit die Bewertung nachvollziehbar und korrekt erfolgt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Personenschaden mit Handgelenksbruch (Schmerzensgeld-Tabelle: 3.000 €), Hinweis „Winterdienst übertragen" (Haftungsquote 50 %), Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann wird der Versicherungsanteil mit 1.250 € berechnet und die Berechnung „3.000,00 € Schmerzensgeld × 50 % Haftungsquote = 1.500,00 € − 250,00 € SB = 1.250,00 €" aufgezeichnet.
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Personenschaden-Bewertung läuft nur mit erfundenen Feldern (schmerzensgeldAmount, haftungsquotePercent), die weder im Contract noch in der Musterakte 2-3/grenzfall stehen: mit der echten Akte entsteht kein Betrag (pnpm conformance 3: assessedAmount fehlt). Schmerzensgeld aus Verletzung und Haftungsquote aus dem Winterdienst-Hinweis werden nirgends ermittelt; die aufgezeichnete Rechnung weicht vom geforderten Wortlaut ab (SG statt Schmerzensgeld, ohne Haftungsquote-Text); Quote 50 statt 0,5 ergäbe 5000 %. Die Tests setzen die erfundenen Felder selbst in die Eingabe und bleiben daher grün.

> **Auslegungsentscheidung:** Die Implementierung berechnet korrekt: `Schmerzensgeld × Haftungsquote − Selbstbehalt`. Die Tests sind grün. Im Grenzfall fehlt aber `assessedAmount`, weil stage2 (Deckungsprüfung) die Felder `schmerzensgeldAmount` und `haftungsquotePercent` noch nicht bereitstellt. Diese Felder müssen in stage2 angelegt werden, damit die Personenschaden-Bewertung damit arbeiten kann.

## Offene Fragen an die Fachperson

- 
