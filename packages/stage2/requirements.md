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

> Der Vertrag muss am Schadentag bestehen, nicht heute. Erster und letzter Vertragstag zählen noch mit; ein inzwischen beendeter Vertrag deckt Schäden aus seiner Laufzeit weiterhin. (Interview vom 2026-11-27)

### T2-REQ-002: Spätmeldung über sechs Monate

- **User Story:** Als Sachbearbeiter:in möchte ich überprüfen, ob die Meldung über sechs Monate nach dem Schadenereignis eingegangen ist, damit ich „unter Vorbehalt" entscheiden kann, statt vollständig zu decken.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Meldung für Vertrag GH-4711587 mit Schadentag 19.12.2025 und Meldedatum 04.11.2026 (11 Monate später), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „conditionalCoverage" und hints enthält einen Hinweis auf die Spätmeldung.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T2-REQ-002 grün (3 Tests). Abgewandelte Akten: Schaden 19.12.2025/Meldung 04.11.2026 und Schaden 01.04.2026/Meldung 31.10.2026 ergeben unter Vorbehalt mit Spätmeldungs-Hinweis; Meldung 30.09.2026 ergibt gedeckt ohne Hinweis; unbekannter Vertrag bleibt nicht gedeckt. Der frühere Blocker (Grenzbereich) ist behoben. conformance 2 grün. Lücken: Tests prüfen den Grenzbereich um genau sechs Monate nicht; eine Meldung mit Uhrzeit am selben Kalendertag nach sechs Monaten gilt als spät. Das Kriterium nennt nur den Fall mit 11 Monaten.

### T2-REQ-003: Eigenschaden nicht gedeckt

- **User Story:** Als Sachbearbeiter:in möchte ich erkennen, ob ein Schaden ein Eigenschaden des Versicherungsnehmers ist, damit ich ihn als „nicht gedeckt" ablehne und trotzdem den Selbstbehalt mitgebe.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Musterakte 1-2/ablehnungskandidat (GH-4712390) mit Anspruchsteller „Hausverwaltung Kramer & Söhne GbR", wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „nicht gedeckt", der Selbstbehalt beträgt 250 € und hints enthält eine Begründung in Kundensprache.
  2. Gegeben ist dieselbe Akte mit Anspruchsteller „Jonas Albers" und dem Hergang „vom Eigentümer selbst genutzte Einliegerwohnung", wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „nicht gedeckt".
  3. Gegeben ist dieselbe Akte mit Schadensart „Personenschaden", wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung weiterhin „nicht gedeckt".
  4. Gegeben ist der Standardfall 1-2/standardfall (GH-4711023, Anspruchsteller „Jonas Albers"), wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung „gedeckt".
  5. Gegeben ist der Standardfall mit Anspruchsteller „Hausverwaltung Müller", wenn die Deckungsprüfung durchgeführt wird, dann ist die Entscheidung ebenfalls „gedeckt".
- **Status:** verifiziert

> Ein Eigenschaden liegt vor, wenn der Anspruchsteller der Versicherungsnehmer oder seine Hausverwaltung laut Vertragsbestand ist (voller Name; Groß-/Kleinschreibung und Leerzeichen egal), oder wenn im Hergang „selbst genutzt" oder „selbst bewohnt" steht und nicht „vermietet". Die Schadensart (Sach- oder Personenschaden) spielt keine Rolle. Bei Eigenschaden lautet die Entscheidung „nicht gedeckt", der Selbstbehalt wird trotzdem mitgegeben. (Interview vom 2026-11-27)
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (5/5). Gegengeprüft mit abgewandelten Akten: Hausverwaltung aus Vertrag, Versicherungsnehmer (andere Schreibweise), 'selbst genutzt'/'selbst bewohnt' lösen nicht gedeckt mit Selbstbehalt 250 und Begründung aus; Albers ohne Merkmal, Müller, 'vermietet' bleiben gedeckt; Personenschaden ändert nichts. Namen kommen aus dem Vertragsbestand. Conformance Stage 2 grün. Lücke: nur Hinweis auf reasoning fehlt (spätere Anforderung).

### T2-REQ-004: Begründung der Entscheidung dokumentieren

- **User Story:** Als Sachbearbeiter:in möchte ich die Begründung meiner Entscheidung dokumentieren, damit die nächste Station versteht, warum ich den Schaden gedeckt, unter Vorbehalt oder nicht gedeckt habe.
- **Akzeptanzkriterien:**
  1. Gegeben ist der Standardfall 1-2/standardfall (GH-4711023, Dachziegel auf Auto), wenn die Deckungsprüfung durchgeführt wird, dann enthält reasoning eine nachvollziehbare Erklärung, z. B. „Vertrag bestand am Schadentag. Ein vom Gebäude herabfallender Dachziegel ist ein typischer Gebäudehaftpflichtschaden gegenüber Dritten."
  2. Gegeben ist der Ablehnungskandidat 1-2/ablehnungskandidat (GH-4712390, Rohrbruch in Einliegerwohnung), wenn die Deckungsprüfung durchgeführt wird, dann enthält reasoning eine Erklärung der Ablehnung, z. B. „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung."
  3. Gegeben ist der Grenzfall 1-2/grenzfall (GH-4711587, Spätmeldung), wenn die Deckungsprüfung durchgeführt wird, dann enthält reasoning einen Hinweis auf das Vorbehalt-Grund, z. B. „Gemeldet wurde er aber erst rund elf Monate später."
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Begründungen sind fester Text und behaupten Dinge, die nicht geprüft werden: Bei Eigenschaden steht immer 'Einliegerwohnung' (auch wenn nur der Name der Antragstellerin mit der Versicherungsnehmerin übereinstimmt, Dachziegel-Akte mit Marta Albrecht als Antragstellerin), bei Spätmeldung steht immer 'über sechs Monate' (Test: Schaden 2026-01-01, Meldung 2026-08-01 ergibt denselben Text; Musterakte wäre rund elf Monate), und 'nicht gedeckt' ohne Eigenschaden sagt pauschal 'nicht oder ist unbekannt', ohne zu unterscheiden. Die Tests prüfen nur einzelne Wörter wie 'schaden' oder 'vertrag' und würden bei falscher Begründung grün bleiben (reasoning.test.ts).

## Offene Fragen an die Fachperson

- 
