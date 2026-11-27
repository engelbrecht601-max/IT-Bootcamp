# Anforderungen Task 1: Schadenaufnahme

Nimmt die Schadenmeldung auf und legt die Grunddaten des Vorgangs an.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T1-REQ-NNN`, fortlaufend ab `T1-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T1-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T1-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T1-REQ-001: Schadenmeldung mit Pflichtangaben aufnehmen und optional erweitern

- **User Story:** Als Sachbearbeiter:in möchte ich die Pflichtangaben einer Schadenmeldung erfassen und optional weitere Informationen hinzufügen, damit ich den Vorgang mit vollständiger oder erweiterter Information anlegen kann.
- **Akzeptanzkriterien:**
  1. Gegeben: Ein Melder mit Versicherungsscheinnummer, Namen des Anspruchstellers, Schadentag, Hergang und Schadensart sowie deren Details (bei Sachschaden: Beschreibung des Sachschadens, bei Personenschaden: Beschreibung der Verletzung). Wenn: Alle fünf Pflichtangaben und die Schadensart-Details vorhanden und valide sind. Dann: Der Vorgang wird angelegt und das Feld `stage1.isComplete` wird auf `true` gesetzt.
  2. Gegeben: Ein Melder ohne eine der fünf Pflichtangaben oder ohne die zur Schadensart gehörenden Details. Wenn: Die Meldung eingegeben wird. Dann: Der Vorgang wird nicht angelegt, `stage1.isComplete` ist `false`, und die fehlende Angabe wird angefordert.
  3. Gegeben: Ein Melder mit Pflichtangaben, Schadensart-Details und zusätzlich Betrag, Kostenvoranschlag, beschädigtes Objekt. Wenn: Diese optionalen Angaben eingegeben werden. Dann: Der Vorgang wird angelegt und alle optionalen Angaben werden erfasst, auch wenn die Schadensart nicht explizit angegeben ist.
  4. Gegeben: Ein Melder mit einem deutschen Datumsformat (z. B. „1.11.2026") oder einem ISO-Format (z. B. „2026-11-01"). Wenn: Das Datum eingegeben wird. Dann: Beide Formate werden akzeptiert und im ISO-Format gespeichert.
  5. Gegeben: Leere Strings, reine Leerzeichen, null oder undefined als Pflichtangabe. Wenn: Validierung läuft. Dann: Sie gelten nicht als gültig und führen zu einem Validierungsfehler.
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Aufnahme prüft die Anforderung nicht richtig: Bei einer fehlenden Pflichtangabe wird kein Kennzeichen 'unvollständig' gesetzt (Kriterium 2). Ein Sachschaden ohne Beschreibung des Sachschadens gilt trotzdem als vollständig angelegt (Kriterium 1/2). Ohne Schadensart wird abgebrochen und die optionalen Angaben gehen verloren (Kriterium 3). Ein unlesbares Datum wie 'gestern' lässt die Aufnahme abstürzen (Kriterium 4). Die Musterakten aus fixtures/1-2 werden abgebrochen.

> Auslegungsentscheidungen:
> - Versicherungsscheinnummer: Normalisierung mit Bindestrichen und Großbuchstaben (z. B. "gh 4711023" → "GH-4711023")
> - Schadendatum: Umwandlung von deutschem Format zu ISO-Format (z. B. "1.11.2026" → "2026-11-01")
> - Beträge: Parsing von deutschen Formaten mit Punkt-Tausender-Trennzeichen (z. B. "2.340 €" → 2340.0)
> - Beschädigtes Objekt: Automatische Kategorisierung nach Schlüsselwörtern in der Beschreibung (Auto → Fahrzeug, Haus → Gebäude, Küche → Möbel)
> - Alter berechnet: Differenz zwischen aktuelles Jahr und Baujahr aus der Beschreibung

## Offene Fragen an die Fachperson

- 
