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
  1. Gegeben ein Personenschaden mit der Verletzung „Handgelenk gebrochen" (Schmerzensgeld laut Tabelle der Fachperson: 3.000 €), dem Hinweis der Deckungsprüfung „Winterdienst war per Mietvertrag an die Mieter im Erdgeschoss übertragen." (Haftungsquote 50 %) und Selbstbehalt 250 €, ohne dass Schmerzensgeld oder Haftungsquote in der Akte vorab stehen, wenn die Bewertung durchgeführt wird, dann wird der Versicherungsanteil mit 1.250 € berechnet und die Berechnung „3.000,00 € Schmerzensgeld (Handgelenk) × 50 % Haftungsquote = 1.500,00 € − 250,00 € SB = 1.250,00 €" aufgezeichnet.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3), Konformität Stufe 3 grün. Musterakte Grenzfall 2-3 ergibt 1.250 € mit exaktem Rechenweg. Abwandlungen (Prellung/SB 100 -> 150 €, ohne Hinweis -> 2.750 €, SB 500 -> 1.000 €) ändern Betrag und Text korrekt. Lücke: 100 % ohne Hinweis ist laut Auslegung noch nicht von der Fachperson bestätigt; Verdienstausfall ist nicht umgesetzt (Kriterium verlangt ihn nicht).

> **Auslegungsentscheidung:** Die Schadenbewertung bestimmt Schmerzensgeld und Haftungsquote selbst; die Deckungsprüfung liefert keine fertigen Beträge. Schmerzensgeld kommt aus der Verletzung (`stage1.injury`) nach der Tabelle der Fachperson: gebrochener Arm oder Handgelenk 3.000 €, Prellung 500 €. Die Haftungsquote kommt aus den Hinweisen der Deckungsprüfung (`stage2.hints`): Ist der Winterdienst an Mieter übertragen, trägt der Versicherungsnehmer nur 50 %. Ohne diesen Hinweis gilt 100 % (Annahme, von der Fachperson noch nicht bestätigt). Verdienstausfall nur mit Nachweis, sonst 0 €. Rechnung: Schmerzensgeld × Haftungsquote − Selbstbehalt.

### T3-REQ-003: Bewertung bei nicht gedecktem Schaden

- **User Story:** Als Sachbearbeiter:in möchte ich Schäden, die nicht gedeckt sind, mit 0 € bewerten und dokumentieren, damit die Regulierung nachvollziehen kann, warum keine Zahlung erfolgt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden mit Deckungsentscheidung „nicht gedeckt" und Forderung 8.900 €, wenn die Bewertung durchgeführt wird, dann wird der Versicherungsanteil mit 0 € berechnet und die Berechnung „Forderung 8.900,00 € − nicht gedeckt, anerkannt 0,00 €" aufgezeichnet.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-003 grün (2 Tests, prüfen Betrag 0 und exakten Berechnungstext). Gegenprobe: Forderung 1.234,50 / 100.000 / 0 € ändert den Text korrekt, Betrag bleibt 0; Entscheidung 'gedeckt' führt zur normalen Bewertung. Betrag und Entscheidung kommen aus der Akte, nichts fest eingetragen. pnpm conformance 3 grün, genau ein Trace-Eintrag. Lücke: Forderung fehlt in der Akte ergibt 0,00 € im Text (nicht verlangt).

### T3-REQ-004: Personenschaden-Bewertung mit Mitverantwortung und Forderungs-Deckel

- **User Story:** Als Sachbearbeiter:in möchte ich Personenschäden bei Mitverantwortung nach der korrekten Rechnungslogik bewerten (Quote → Forderungs-Deckel → Selbstbehalt), damit der Betrag immer stimmt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Personenschaden mit Schmerzensgeld 3.000 € (Handgelenk), Haftungsquote 50 %, Forderung 1.200 € und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann wird der Versicherungsanteil mit 950 € berechnet und die Berechnung aufgezeichnet als „3.000,00 € Schmerzensgeld (Handgelenk) × 50 % Haftungsquote = 1.500,00 € → gedeckelt auf Forderung 1.200,00 € − 250,00 € SB = 950,00 €".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-004 grün (2 Tests, prüfen Betrag und exakten Rechenweg-Text). Gegenprobe mit geänderter Forderung (800/5000), Selbstbehalt, Verletzung (Prellung) und ohne Winterdienst-Hinweis: Betrag und Text ändern sich korrekt; 'gedeckelt auf Forderung' steht nur, wenn wirklich gedeckelt wird (Forderung 5.000 ergibt 1.250). Werte kommen aus der Akte bzw. der Schmerzensgeld-Tabelle des Interviews. pnpm conformance 3 grün, genau ein Trace-Eintrag. Frühere Blocker (Wortlaut, unbedingter Deckel-Text) sind behoben. Lücke: Test für den Fall ohne Deckel fehlt (nicht verlangt).

> **Auslegungsentscheidung:** Der Forderungs-Deckel wird angewendet, wenn die `claimedAmount` (Forderung) in der Akte vorhanden ist. Die Rechnungslogik ist: Schmerzensgeld × Haftungsquote → min(Ergebnis, Forderung) − Selbstbehalt. Damit wird der berechnete Anspruch auf die tatsächlich eingereichte Forderung begrenzt, bevor der Selbstbehalt abgezogen wird. Die T3-REQ-002-Logik (ohne Deckel) bleibt erhalten, wenn die Forderung fehlt.

## Offene Fragen an die Fachperson

- 
