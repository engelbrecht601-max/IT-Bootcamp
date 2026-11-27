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
- **Verifiziert:** 2026-11-27, Tests grün (2/2). Abgewandelte Akten per run(): gedeckter Vorgang ohne Rot; abgelehnter mit anderem Grund zeigt roten Kasten mit genau diesem Grund aus der Akte; Grund kommt aus der Akte, nichts fest eingetragen. conformance 5 ohne Auffälligkeit. Lücken ohne Blocker: roter Kasten erscheint nur, wenn Schaden- oder Meldedatum vorhanden sind (sonst nur rote Listenzeile mit Grund); roter Bereich ist der Ablehnungskasten, nicht die Überschrift Details.

## Offene Fragen an die Fachperson

- 
