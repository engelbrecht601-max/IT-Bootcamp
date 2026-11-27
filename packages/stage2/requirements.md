# Anforderungen Task 2: Deckungsprüfung

Prüft, ob für den gemeldeten Schaden Versicherungsschutz besteht.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T2-REQ-NNN`, fortlaufend ab `T2-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T2-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T2-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T2-REQ-001: Versicherungsschutz prüfen und bestätigen

- **User Story:** Als Sachbearbeiter:in der Deckungsprüfung möchte ich überprüfen, ob der gemeldete Schaden unter den Versicherungsschutz fällt, damit ich die korrekte Entscheidung treffe.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Meldung für Vertrag GH-4711023 mit Schadentag 2026-11-01 (Der Schaden: Dachziegel vom Mehrfamilienhaus auf Auto des Nachbarn), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „gedeckt" und der Selbstbehalt beträgt 250 €.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2/2). Abgewandelte Akten: Vertrag GH-4700001 (abgelaufen) und unbekannte Nummer ergeben 'nicht gedeckt' ohne Selbstbehalt; GH-4711587 ergibt gedeckt mit 250 aus den Stammdaten; Entscheidung und Selbstbehalt kommen aus Stammdaten, nichts fest im Code. Conformance Stage 2 grün, genau ein Trace-Eintrag. Lücken: Schadentag wird nicht gegen Vertragsbeginn geprüft (laut Auslegung nur 'heute aktiv', nicht Teil dieser Anforderung); Test für abgelaufenen Vertrag prüft nur 'nicht gleich gedeckt'.

> Ein Schaden ist nur gedeckt, wenn der Versicherungsvertrag heute noch aktiv ist (nicht nur zum Zeitpunkt des Schadens). Das heißt, ein abgelaufener Vertrag – auch wenn der Schaden während der Laufzeit gemeldet wurde – wird nicht mehr abgesichert.

### T2-REQ-002: Spätmeldung über sechs Monate

- **User Story:** Als Sachbearbeiter:in möchte ich überprüfen, ob die Meldung über sechs Monate nach dem Schadenereignis eingegangen ist, damit ich „unter Vorbehalt" entscheiden kann, statt vollständig zu decken.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Meldung für Vertrag GH-4711587 mit Schadentag 19.12.2025 und Meldedatum 04.11.2026 (11 Monate später), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „conditionalCoverage" und hints enthält einen Hinweis auf die Spätmeldung.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T2-REQ-002 grün (3 Tests). Abgewandelte Akten: Schaden 19.12.2025/Meldung 04.11.2026 und Schaden 01.04.2026/Meldung 31.10.2026 ergeben unter Vorbehalt mit Spätmeldungs-Hinweis; Meldung 30.09.2026 ergibt gedeckt ohne Hinweis; unbekannter Vertrag bleibt nicht gedeckt. Der frühere Blocker (Grenzbereich) ist behoben. conformance 2 grün. Lücken: Tests prüfen den Grenzbereich um genau sechs Monate nicht; eine Meldung mit Uhrzeit am selben Kalendertag nach sechs Monaten gilt als spät. Das Kriterium nennt nur den Fall mit 11 Monaten.

### T2-REQ-003: Eigentumsschaden nicht gedeckt

- **User Story:** Als Sachbearbeiter:in möchte ich überprüfen, ob der Schaden am eigenen Gebäude des Versicherungsnehmers entstanden ist, damit ich die korrekte Entscheidung treffe.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Meldung für Vertrag GH-4712390 mit Schadentag 2026-10-28 (Rohrbruch in der Einliegerwohnung: Wasserschaden an Parkett und Küche, vom Versicherungsnehmer selbst genutzt), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „nicht gedeckt", und hints enthält „Eigentumsschaden am Gebäude des Versicherungsnehmers".
  2. Gegeben ist die Meldung für Vertrag GH-4712390 mit Schadentag 2026-10-28 (Rohrbruch in der Einliegerwohnung: Wasserschaden an Parkett und Küche), ohne Angabe, wer die Wohnung nutzt, wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „nicht gedeckt", und hints enthält „Eigentumsschaden am Gebäude des Versicherungsnehmers".
  3. Gegeben ist die Meldung für Vertrag GH-4712390 mit Schadentag 2026-10-28 (Wasserschaden in der Nachbarwohnung, gemeldet durch den dortigen Eigentümer oder die Hausverwaltung), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „gedeckt", und hints enthält „kein Eigentumsschaden".
  4. Gegeben ist die Meldung für Vertrag GH-4712390 mit Schadentag 2026-10-15 (Leitungsschaden im Erdgeschoss. Wasser hat die Einbauküche des Eigentümers beschädigt.), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „nicht gedeckt", und hints enthält „Eigentumsschaden am Gebäude des Versicherungsnehmers".
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Prüfung entscheidet nur nach Schlagwörtern im Freitext (Nachbar, Einliegerwohnung, Eigentümer) und wertet nie aus, wer die Wohnung nutzt oder wer meldet. Wasser aus der Wohnung darüber (gemeldet vom Mieter) wird als Eigentumsschaden abgelehnt. Ein Brandschaden mit zufälligem Wort Nachbar gilt als kein Eigentumsschaden. Eine Einliegerwohnung, die der Mieter bewohnt, wird als Eigentumsschaden abgelehnt. Alles andere gilt pauschal als Eigentumsschaden.

## Offene Fragen an die Fachperson

- 
