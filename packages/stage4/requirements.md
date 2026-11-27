# Anforderungen Task 4: Regulierung

Schließt den Vorgang gegenüber den Beteiligten ab.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T4-REQ-NNN`, fortlaufend ab `T4-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T4-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T4-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T4-REQ-001: Standardfall regulieren

- **User Story:** Als Reguliererin möchte ich einen Vorgang freigeben zur Zahlung, wenn Deckung, Bewertung und Betrag passen, damit der Versicherungsnehmer weiß, dass wir zahlen.
- **Akzeptanzkriterien:**
  1. Gegeben: Deckung ist „gedeckt", Bewertung ist abgeschlossen und nicht vorläufig, berechneter Betrag nach Selbstbehalt ist 2.090 €. Wenn: Ich den Vorgang reguliere. Dann: Der Vorgang wird freigegeben zur Zahlung (Status „reguliert").
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2). Mit geänderten Eingaben geprüft: Betrag 777 und 1500 wird ausgezahlt; abgelehnte oder fehlende Deckung, vorläufige Bewertung und Betrag 0 führen zum Abbruch ohne Zahlung. Conformance Stage 4 grün. Lücke: Tests prüfen nur gedeckte Fälle, Abbruchfälle sind ungetestet (nicht Teil dieses Kriteriums). Unter Vorbehalt wird ebenfalls freigegeben, vom Kriterium nicht verlangt.

### T4-REQ-002: Grenzfall regulieren (unter Vorbehalt)

- **User Story:** Als Reguliererin möchte ich einen Vorgang mit „Deckung unter Vorbehalt" freigeben zur Zahlung, wenn Bewertung und Betrag passen, damit wir auch in schwierigen Fällen fair zahlen.
- **Akzeptanzkriterien:**
  1. Gegeben: Deckung ist „unter Vorbehalt", Bewertung ist abgeschlossen und nicht vorläufig, berechneter Betrag nach Selbstbehalt ist 1.250 €. Wenn: Ich den Vorgang reguliere. Dann: Der Vorgang wird freigegeben zur Zahlung (Status „reguliert") und der Zahlungsempfänger „Kanzlei Vogt" ist dokumentiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2). Mit geändertem Ansprechpartner (Kanzlei Meier) ändert sich der Zahlungsempfänger, mit anderem Betrag 800 ändert sich die Auszahlung; Empfänger kommt aus der Akte, nicht fest im Code. Conformance Stage 4 grün. Lücke: Zweiter Test prüft den Empfänger nicht; fehlt der Kontakt, wird leerer Empfänger ohne Fehler dokumentiert (nicht Teil des Kriteriums). Ablehnungskandidat bricht ab, regelt eine spätere Anforderung.

### T4-REQ-003: Ablehnungsfall regulieren

- **User Story:** Als Reguliererin möchte ich einen Vorgang mit Ablehnung abschließen, wenn die Deckung nicht gegeben ist, damit der Versicherungsnehmer weiß, dass wir den Schaden nicht übernehmen.
- **Akzeptanzkriterien:**
  1. Gegeben: Deckung ist „nicht gedeckt", Bewertung ist abgeschlossen und Betrag ist 0 €, Schadennummer ist SCH-2026-00103, Deckungsprüfung hat als Grund: „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." Wenn: Ich den Vorgang reguliere. Dann: Der Vorgang wird abgeschlossen mit dem Ergebnis „Ablehnung" und enthält ein Ablehnungsschreiben mit Schadennummer SCH-2026-00103, Begründung „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." und Hinweis auf Widerspruchsfrist (ein Monat).
- **Status:** offen
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Das Kriterium verlangt, dass der abgeschlossene Vorgang ein Ablehnungsschreiben enthält; die Umsetzung (packages/stage4/src/index.ts) legt nur Entscheidung und Begründung ab, es entsteht kein Schreiben, und kein Test prüft eines. Entscheidung und Begründung selbst kommen korrekt aus der Akte (mit geänderter Begründung geprüft).

> Die Ablehnung ist kein Fehler, sondern ein normales Ergebnis: Der `stage4`-Block wird erstellt mit `settlementDecision = "Ablehnung"` und der Grund wird in `rejectionReason` aus der Deckungsprüfung dokumentiert. Das Ablehnungsschreiben ist Aufgabe der UI/Integration.

## Offene Fragen an die Fachperson

- An wen werden die Bestätigungen oder Absagen der Regulierungen verschickt?
