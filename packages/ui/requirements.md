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

### T5-REQ-001: Aktuelle Stage und Status oben prominent zeigen

- **User Story:** Als Sachbearbeiter:in möchte ich oben in der Detailansicht groß sehen, in welcher Stage ein Vorgang gerade steht und ob er abgeschlossen oder abgebrochen wurde, damit ich sofort weiß, wo es weitergeht.
- **Akzeptanzkriterien:**
  1. Gegeben der Standardfall (SCH-2026-00101), wenn die Detailansicht geladen wird, dann zeigt sie oben groß: „Stage 4: Zahlung durchgeführt, 2.090,00 €"
  2. Gegeben der Ablehnungsfall (SCH-2026-00103), wenn die Detailansicht geladen wird, dann zeigt sie oben groß: „Stage 4: Ablehnung – Keine Deckung"
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2 von 2). Abgewandelte Akten geprüft: Betrag 1234,50 und 1.000.000 wird richtig formatiert, andere Stage wird übernommen, Ablehnung ohne 'nicht gedeckt' zeigt nicht fälschlich 'Keine Deckung'. Werte kommen aus der Akte, nichts fest eingetragen. Lücke: Ablehnung aus anderem Grund zeigt nur 'Ablehnung' (von dieser Anforderung nicht verlangt). Tests nutzen includes statt exakter Zeile.

> Betrag immer mit zwei Dezimalstellen formatiert (z. B. "2.090,00 €"), Euro-Symbol manuell angehängt für konsistente Ausgabe.

### T5-REQ-002: Grenzfall verdeutlichen (unter Vorbehalt)

- **User Story:** Als Sachbearbeiterin möchte ich in der Detailansicht sofort erkennen, dass eine Deckungsentscheidung „unter Vorbehalt" ist, damit ich das mit besonderem Augenmerk verfolge.
- **Akzeptanzkriterien:**
  1. Gegeben der Grenzfall (SCH-2026-00102), wenn die Detailansicht geladen wird, dann zeigt sie deutlich an, dass die Deckungsentscheidung „unter Vorbehalt" ist.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-002: 2 von 2 grün. Gegenprobe mit run(): Grenzfall zeigt '– unter Vorbehalt' in der großen Statuszeile; Standardfall und Grenzfall mit Entscheidung 'gedeckt' zeigen es nicht; 'nicht gedeckt' zeigt es nicht. Wert kommt aus der Akte (Deckungsentscheidung), nichts fest eingetragen. Lücken: Tests prüfen nur, dass der Text vorkommt, es gibt keinen Test, dass andere Fälle ihn nicht zeigen; Hinweis erscheint auch bei Akten in früheren Stages (Stage 2 mit leerem Status). Stage-Conformance nicht anwendbar (UI).

### T5-REQ-003: Ablehnung in der Vorgangsübersicht anzeigen

- **User Story:** Als Sachbearbeiterin möchte ich in der Vorgangsübersicht sofort erkennen, wenn ein Vorgang abgelehnt wurde, damit ich schnell sehe, welche Vorgänge Aufmerksamkeit brauchen.
- **Akzeptanzkriterien:**
  1. Gegeben der Ablehnungsfall (SCH-2026-00103), wenn die Detailansicht geladen wird, dann zeigt die Statuszeile das Wort „Abgelehnt" in roter Farbe.
  2. Gegeben der Standardfall (SCH-2026-00101), wenn die Detailansicht geladen wird, dann zeigt die Statuszeile nicht „Abgelehnt".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-003: 8 von 8 grün. Gegenprobe: Ablehnungsfall (SCH-2026-00103) zeigt Abgelehnt in rot (mit Grund Keine Deckung nur bei nicht gedeckt), Standardfall zeigt es nicht, Standardfall mit geänderter Entscheidung Ablehnung zeigt es. Farbe auf blau geändert: 2 Tests werden rot (früherer Blocker behoben, status.test.ts prüft die Farbe streng). Lücken: Ein Test in overview.test.ts ist weiter schwach (akzeptiert fett statt rot), durch den strengen Test aber abgedeckt; Wortlaut Abgelehnt von der Fachperson nicht bestätigt. Conformance nicht anwendbar (UI).

> Das HTML zeigt „Abgelehnt" statt „Ablehnung", um die Handlung (das Ablehnen) deutlich zu machen.

### T5-REQ-004: Bearbeitungsschritt anzeigen (wenn nicht fertig)

- **User Story:** Als Sachbearbeiterin möchte ich für jeden Vorgang sehen, in welchem Bearbeitungsschritt (Schadenaufnahme, Deckungsprüfung, Schadenbewertung, Regulierung) er sich gerade befindet, wenn er noch nicht fertig ist, damit ich auf einen Blick weiß, was als nächstes zu tun ist.
- **Akzeptanzkriterien:**
  1. Gegeben die Standardfallakte nach Schadenaufnahme (fixtures/1-2/standardfall), wenn die Detailansicht geladen wird, dann zeigt sie an: „In Bearbeitung: Deckungsprüfung"
  2. Gegeben die Standardfallakte nach Deckungsprüfung (fixtures/2-3/standardfall), wenn die Detailansicht geladen wird, dann zeigt sie an: „In Bearbeitung: Schadenbewertung"
  3. Gegeben die Standardfallakte nach Schadenbewertung (fixtures/3-4/standardfall), wenn die Detailansicht geladen wird, dann zeigt sie an: „In Bearbeitung: Regulierung"
  4. Gegeben die Standardfallakte nach Regulierung (fixtures/4-ende/standardfall), wenn die Detailansicht geladen wird, dann zeigt sie nicht „In Bearbeitung"
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-004: 5 Tests grün. Alle zwölf Musterakten und abgewandelte Stufen (1 bis 4) durch run() geschickt: Anzeige folgt der Stufe (Schadenaufnahme, Deckungsprüfung, Schadenbewertung, Regulierung), bei Zahlung/Ablehnung in Stufe 4 keine Anzeige 'In Bearbeitung'. Keine festen Werte. Der frühere Hinweis auf 'Schadensmeldung' trifft nicht zu. Lücke: Stufe 1 und Stufe-4-in-Arbeit haben keinen eigenen Test; der Test mit geänderter Akte ändert nur die Schadennummer.

### T5-REQ-005: Bearbeiterin in der Statuszeile anzeigen (wenn verfügbar)

- **User Story:** Als Sachbearbeiterin möchte ich in der Statuszeile oben sehen, wer den Vorgang aktuell bearbeitet, damit ich bei Fragen weiß, wen ich ansprechen kann.
- **Akzeptanzkriterien:**
  1. Gegeben der Standardfall mit einem Bearbeiter in stage2, wenn die Detailansicht geladen wird, dann zeigt die Statuszeile nach dem Stufennamen einen Namen an.
  2. Gegeben der Standardfall ohne Bearbeiter in stage2, wenn die Detailansicht geladen wird, dann zeigt die Statuszeile keinen zusätzlichen Namen.
- **Status:** gestrichen
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Bearbeiternamen stehen nur in den Musterakten, weil die Oberfläche die gemeinsamen Dateien in fixtures/ selbst verändert hat (assignedTo ergänzt). Der Contract kennt kein Feld für den Bearbeiter, mit den echten Musterakten zeigt die Statuszeile keinen Bearbeiter; die Tests sind nur dank der geänderten Akten grün.

### T5-REQ-006: Ablehnung in der Detailansicht deutlich anzeigen

- **User Story:** Als Sachbearbeiterin möchte ich in der Detailansicht beim Abschluss deutlich erkennen, wenn ein Vorgang abgelehnt wurde, damit ich die Ablehnung nicht übersehe.
- **Akzeptanzkriterien:**
  1. Gegeben der Ablehnungsfall (fixtures/4-ende/ablehnungskandidat), wenn die Detailansicht geladen wird, dann zeigt die Seite außer der Statuszeile oben noch eine zweite, deutlich erkennbare Warnung an, dass der Vorgang abgelehnt ist.
  2. Gegeben der Standardfall (fixtures/4-ende/standardfall), wenn die Detailansicht geladen wird, dann zeigt die Seite diese Warnung nicht.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-006: 3 Tests grün. Gegenprobe mit den echten Musterakten aus 4-ende: Ablehnungsfall zeigt die Warnung, Standard- und Grenzfall nicht. Entscheidung auf Zahlung bzw. Ablehnung umgedreht: Warnung verschwindet bzw. erscheint. Warnung hängt an der Regulierungsentscheidung, nichts fest eingetragen. Lücke: Test 3 ändert nur Schadennummer und Beträge, nicht die Entscheidung; Standardfall-Test prüft nur Wortabwesenheit. Conformance nicht anwendbar (Oberfläche).

## Offene Fragen an die Fachperson

- 
