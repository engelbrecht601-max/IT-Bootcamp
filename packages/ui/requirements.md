# Anforderungen Task 5: Oberfläche

Zeigt Sachbearbeitenden den Vorgang über alle vier Stages hinweg.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T5-REQ-NNN`, fortlaufend ab `T5-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T5-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T5-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T5-REQ-001: Vorgangsliste mit Statusmeldung anzeigen

- **User Story:** Als Sachbearbeiter:in möchte ich eine Übersicht aller Vorgänge mit Schadennummer, Anspruchsteller, Schadensart, Stage und Statusmeldung direkt in der Liste sehen, damit ich auf einen Blick erfasse, wo jeder Vorgang steht.
- **Akzeptanzkriterien:**
  1. Gegeben ein Vorgang SCH-2026-00101, Anspruchsteller Jonas Albers, Schadensart Sachschaden, Stage 2 (Deckungsprüfung), ohne Fehler. Wenn ich die Liste aufrufe, dann sehe ich in der Listenzeile Schadennummer, Anspruchsteller, Schadensart, Stage und die Meldung „Standardworkflow fortsetzbar: Stage 3".
  2. Gegeben ein Vorgang wurde abgebrochen. Wenn ich die Liste aufrufe, dann ist die Listenzeile gelb hinterlegt und die Statusmeldung zeigt den Grund für den Abbruch.
  3. Gegeben ein Vorgang wurde abgelehnt. Wenn ich die Liste aufrufe, dann ist die Listenzeile rot hinterlegt und die Statusmeldung zeigt den Grund für die Ablehnung.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (5/5). Mit abgewandelten Akten aus fixtures/ geprüft: Name, Schadensart, Schadennummer und Stage kommen aus der Akte, Meldung zählt Stage+1 mit; Ablehnungskandidat (Deckung 'nicht gedeckt') wird rot mit echter Begründung, Fehler mit anderem Code gelb mit Fehlertext. conformance 5 ohne Beanstandung. Lücken ohne Blocker: Tests prüfen Farbe/Stage nur lose (Regex); Ablehnung per Fehlercode ist auf KEINE_DECKUNG festgelegt, andere Fehlercodes gelten als Abbruch; Stage wird als Zahl ohne Bezeichnung gezeigt; Texte werden nicht HTML-maskiert; ohne Fehlertext erscheint 'undefined'.

### T5-REQ-002: Schaden- und Meldedatum in Detailansicht

- **User Story:** Als Sachbearbeiter:in möchte ich in der Detailansicht das Schadendatum und das Meldedatum sehen, damit ich weiß, wie lange ein Fall schon liegt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Vorgang SCH-2026-00102, Schadendatum 19.12.2025, Meldedatum 04.11.2026. Wenn ich die Detailansicht aufrufe, dann sehe ich beide Daten in deutschem Format (19.12.2025 und 04.11.2026).
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2/2). Abgewandelte Akten per run(): Meldezeit 04.11.2026 23:30 UTC erscheint als 05.11.2026, 30.06.2025 22:30 UTC als 01.07.2025 (deutsche Zeit, der frühere Blocker ist behoben); Daten kommen aus der Akte. Lücke ohne Blocker: kein Test prüft die Zeitzonenumrechnung; Schadendatum ohne Uhrzeit wird nicht umgerechnet-sicher getestet.

### T5-REQ-003: Abgelehnte Vorgänge in Detailansicht rot kennzeichnen

- **User Story:** Als Sachbearbeiter:in möchte ich in der Detailansicht sofort erkennen, wenn ein Vorgang abgelehnt wurde, damit ich weiß, dass er nicht weiterbearbeitet wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein abgelehnter Vorgang SCH-2026-00103 mit dem Grund „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." Wenn ich die Detailansicht öffne, dann ist der Vorgangskopf rot hinterlegt und der Grund steht leserlich neben oder unter der Statuszeile.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die rote Ablehnungsanzeige in der Detailansicht erscheint nur, wenn die Akte ein Schaden- oder Meldedatum hat; ohne Datum fehlt sie komplett (nur die rote Listenzeile bleibt). Der Test prüft nur, ob irgendwo 'red' vorkommt, und bleibt auch grün, wenn die Detailansicht gar nicht rot wäre, weil die Listenzeile schon rot ist. Zudem ist nicht der Vorgangskopf rot, sondern nur ein Kasten im Detailbereich.

### T5-REQ-004: Log der Bearbeitungsschritte

- **User Story:** Als Sachbearbeiter:in möchte ich in der Detailansicht die vollständige Bearbeitungshistorie sehen, damit ich nachvollziehe, wie ein Vorgang bearbeitet wurde.
- **Akzeptanzkriterien:**
  1. Gegeben ein Vorgang SCH-2026-00101 mit einem Bearbeitungsschritt: Stage 1 am 03.11.2026 um 09:40 Berliner Zeit (UTC 08:40Z), Aktion „erfasst", Notiz „Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor." Wenn ich die Detailansicht aufrufe, dann sehe ich diesen Eintrag mit Stage-Nummer, Datum, Uhrzeit, Aktion und Notiz.
  2. Gegeben ein Vorgang ohne Schadendatum oder Meldedatum, aber mit Bearbeitungsschritten. Wenn ich die Detailansicht aufrufe, dann sehe ich die Bearbeitungshistorie trotzdem.
  3. Gegeben ein Bearbeitungsschritt ohne Notiz. Wenn ich die Detailansicht aufrufe, dann sehe ich den Eintrag, aber kein „undefined".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts packages/ui/src/detail.test.ts packages/ui/requirements.md
- **Verifiziert:** 2026-11-27, Tests grün (4/4). Eigene Gegenprobe mit Sommerzeit (Juli: 10:40), Zeitumstellung (März), leerer und fehlender Notiz, Akte ohne Schaden-/Meldedatum: Historie erscheint, Zeit korrekt in Berliner Zeit, kein 'undefined'. 09:40 Berliner Zeit entspricht 08:40Z, wie im Kriterium verlangt. Der frühere Blocker ist behoben. Lücke: Die Auslegungsnotiz in requirements.md ist missverständlich formuliert, aber ohne Folgen für das Ergebnis.

> **Auslegungsentscheidung:** Uhrzeiten werden in deutsche Zeit (Europe/Berlin) konvertiert wie Daten in T5-REQ-002. Die Musterakte zeigt UTC (08:40Z), was in Berlin-Zeit 09:40 ist (November = UTC+1). Tests müssen für deutsche Zeit neu geschrieben werden.

### T5-REQ-005: Vorgänge aus der Liste in die Detailansicht öffnen

- **User Story:** Als Sachbearbeiter:in möchte ich aus der Vorgangsliste einen Vorgang anklicken und die Detailansicht öffnen, damit ich schnell sehe, wie der Vorgang bearbeitet wurde.
- **Akzeptanzkriterien:**
  1. Gegeben die Vorgangsliste mit Vorgang SCH-2026-00101 (Jonas Albers, Sachschaden, Stage 2). Wenn ich auf den "Details"-Button klicke, dann sehe ich die Detailansicht mit der Vorgangsnummer SCH-2026-00101 und allen Bearbeitungsschritten.
  2. Gegeben ein abgelehnter Vorgang SCH-2026-00103 in der Liste. Wenn ich auf den "Details"-Button klicke, dann ist die Detailansicht rot hinterlegt und zeigt den Ablehnungsgrund.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-005: 7 Tests grün. Gegenprobe: rote Hinterlegung in der Detailansicht entfernt, dann schlägt der Test 'Detailansicht rot für abgelehnten Vorgang' fehl. Mit den echten Musterakten (SCH-2026-00103 in 2-3, 3-4, 4-ende) erscheint rot und Ablehnungsgrund aus der Akte; Nummer, Schritte und Grund kommen aus der Eingabe, nichts fest eingetragen. Lücken: Der Klick (Umschalten der Ansicht) wird nur am Quelltext geprüft, nicht im Browser. In der Akte 1-2 (noch ohne Deckungsentscheidung) ist die Detailansicht nicht rot, das regelt diese Anforderung nicht. Ein älterer, schwacher Test (Prüfung auf das Wort 'ablehnung') bleibt, wird aber vom stärkeren Test abgedeckt.

### T5-REQ-006: Verbesserung der Vorgangsanzeige

- **User Story:** Als Sachbearbeiter:in möchte ich, dass die Vorgangsanzeige vollständig und fehlerresistent ist, damit ich alle wichtigen Informationen zuverlässig sehe.
- **Akzeptanzkriterien:**
  1. Gegeben ein abgelehnter Vorgang SCH-2026-00103 mit dem Grund „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." Wenn ich die Detailansicht aufrufe, dann sehe ich die rote Ablehnungsanzeige mit diesem Grund.
  2. Gegeben ein Vorgang SCH-2026-00101 in Stage 2. Wenn ich die Vorgangsliste aufrufe, dann sehe ich die Stage mit Bezeichnung, z. B. „Stage 2: Deckungsprüfung".
  3. Gegeben ein Bearbeitungsschritt ohne Notiz. Wenn ich die Detailansicht aufrufe, dann sehe ich keinen Text „undefined", sondern ein Leerzeichen oder „–".
  4. Gegeben ein Ablehnungsgrund mit Sonderzeichen wie „<", „>" oder „&". Wenn ich die Detailansicht aufrufe, dann werden diese Zeichen korrekt angezeigt und beeinträchtigen nicht die Darstellung der Seite.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-006: 5 Tests grün. Gegenproben: Bezeichnung 'Deckungsprüfung' im Code ersetzt -> 1 Test rot; Maskierung entfernt -> 1 Test rot (frühere Blocker behoben). Abgewandelte Akte (andere Nummer, Stage 1/2/3/4, Sonderzeichen in Name, Grund, Notiz, fehlende Notiz): alles kommt aus der Eingabe, kein 'undefined', Zeichen maskiert, rot nur bei 'nicht gedeckt'. pnpm conformance 5 grün. Lücke: Die Stage-Bezeichnung steht nur im Details-Knopf der Zeile, die Spalte Stage zeigt nur die Zahl; Test 1 prüft nur den Anfang des Ablehnungsgrunds.

### T5-REQ-007: Abgeschlossenen Vorgang korrekt kennzeichnen

- **User Story:** Als Sachbearbeiter:in möchte ich sehen, wenn ein Vorgang abgeschlossen ist, statt Stage 5 zu sehen, damit ich weiß, dass der Fall fertig bearbeitet ist.
- **Akzeptanzkriterien:**
  1. Gegeben ein abgeschlossener Vorgang aus `fixtures/4-ende/standardfall.json`. Wenn ich die Vorgangsliste aufrufe, dann sehe ich „Abgeschlossen" statt „Stage 5".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-007 grün (2 Tests). Gegenprobe mit run(): 4-ende Standardfall und Grenzfall zeigen 'Abgeschlossen' ohne 'Stage 5'; 3-4 Standardfall/Grenzfall (Regulierung noch ohne Ergebnis) zeigen es nicht mehr (früherer Blocker behoben); 4-ende Standardfall ohne Entscheidung der Regulierung zeigt es nicht; Ablehnungskandidat zeigt es nicht. Lücke: kein Test für 'noch nicht abgeschlossen'; Kriterium verlangt es nicht. Stage-Konformität nicht relevant (UI).

### T5-REQ-008: Vorgangsübersicht als Kartenansicht mit Modal-Details

- **User Story:** Als Sachbearbeiter:in möchte ich beim Öffnen der Oberfläche eine moderne Kartenansicht aller Vorgänge sehen und einen Vorgang anklicken können, um seine Details in einem Modal zu sehen, damit ich effizient arbeiten kann.
- **Akzeptanzkriterien:**
  1. Gegeben alle Vorgänge aus den Musterakten. Wenn ich die Startseite öffne, dann sehe ich eine Kartenansicht mit einer Karte pro Vorgang. Jede Karte zeigt Schadennummer (z.B. SCH-2026-00101), Anspruchsteller (z.B. Jonas Albers), Schadenart (z.B. Sachschaden) und Stage (z.B. „Stage 2: Deckungsprüfung").
  2. Gegeben ein abgelehnter Vorgang SCH-2026-00103. Wenn ich die Startseite öffne, dann ist die Karte rot hinterlegt und zeigt nicht nur ein Symbol, sondern auch deutlich Text, dass dieser Vorgang abgelehnt wurde (z.B. „Abgelehnt").
  3. Gegeben ein Vorgang SCH-2026-00101 in der Kartenansicht. Wenn ich auf die Karte klicke, dann öffnet sich ein Modal mit den vollständigen Details: Vorgangsnummer, Schaden- und Meldedatum, Bearbeitungsverlauf mit Stage, Datum, Uhrzeit, Aktion und Notiz.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-008 gruen (7 Tests). Gegenprobe mit run() ueber alle 12 Musterakten und abgewandelte Eingaben: Nummer, Name, Schadenart, Stage kommen aus der Akte; Ablehnung (rotes Banner ABGELEHNT, rote Statusanzeige, Grund) nur bei 'nicht gedeckt' oder KEINE_DECKUNG, nicht bei 'gedeckt'; Modal zeigt Vorgangsnummer, Schaden-/Meldedatum und Verlauf mit Stage, Datum, Uhrzeit (Berlin, 21:30Z wird 23:30), Aktion, Notiz aus der Akte. Luecken: einige Test-Muster sind schwach (z.B. 'Meldedatum' als Wortvergleich); Stage steht als '2 (Deckungsprüfung)' statt 'Stage 2: Deckungsprüfung'; abgelehnte Karte hat weissen Grund mit rotem Banner/Rand statt vollflaechig rot; run() rendert eine Akte, keine Liste. Conformance nicht relevant (UI).

### T5-REQ-009: Vorgangsübersicht als Tabelle mit Spalten und Ablehnung-Indikator

- **User Story:** Als Sachbearbeiter:in möchte ich beim Öffnen der Oberfläche auf dem Startbildschirm sofort eine Tabellenübersicht aller Vorgänge mit Schadennummer, Anspruchsteller, Schadensart, Stage und Statusmeldung sehen, damit ich auf einen Blick erfasse, wo jeder Vorgang steht. Abgelehnte Vorgänge sollen einen roten Indikator in einer zusätzlichen Spalte haben statt rot hinterlegt zu sein.
- **Akzeptanzkriterien:**
  1. Gegeben alle Vorgänge aus den Musterakten. Wenn ich die Startseite öffne, dann sehe ich eine Tabellenübersicht, nicht eine Kartenansicht, mit einer Zeile pro Vorgang. Jede Zeile zeigt Schadennummer (z.B. SCH-2026-00101), Anspruchsteller (z.B. Jonas Albers), Schadensart (z.B. Sachschaden), Stage (z.B. „Stage 2") und Statusmeldung.
  2. Gegeben ein Vorgang SCH-2026-00101 in Stage 2. Wenn ich die Startseite öffne, dann ist die Tabellenzeile nicht rot hinterlegt.
  3. Gegeben ein abgelehnter Vorgang SCH-2026-00103, Anspruchsteller Hausverwaltung Kramer & Söhne GbR, Schadensart Sachschaden, Stage 3. Wenn ich die Startseite öffne, dann ist die Tabellenzeile nicht rot hinterlegt, aber die letzte Spalte zeigt einen roten Punkt, um anzuzeigen, dass dieser Vorgang abgelehnt wurde.
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts packages/ui/src/table.test.ts
- **Verifiziert:** nein, 2026-11-27: Die Tests sind zu schwach: Die Stage-Spalte wird nur mit /2|Stage 2/ geprüft (trifft schon auf '2026' in der Schadennummer, table.test.ts Test 1), der rote Punkt wird nicht als letzte Spalte der richtigen Zeile geprüft, und die Zeilenzahl nur mit 'mindestens 2'; eine falsche Stage-Anzeige oder ein Punkt in der falschen Spalte bliebe grün. Die Umsetzung selbst verhielt sich bei allen 12 Musterakten und abgewandelten Eingaben richtig.

## Offene Fragen an die Fachperson

- 
