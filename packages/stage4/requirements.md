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
  1. Gegeben: Deckung ist „nicht gedeckt", Bewertung ist abgeschlossen und Betrag ist 0 €, Schadennummer ist SCH-2026-00103, Deckungsprüfung hat als Grund: „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." Wenn: Ich den Vorgang reguliere. Dann: Der Vorgang wird abgeschlossen mit dem Ergebnis „Ablehnung" und speichert die Begründung „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung."
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/settlement.test.ts
- **Verifiziert:** 2026-11-27, Tests grün (2). Mit geändertem Grund ändert sich die gespeicherte Begründung; mit Deckung gedeckt und Betrag 500 entsteht Zahlung statt Ablehnung. Entscheidung und Begründung kommen aus der Akte. Conformance Stage 4 grün, ein Trace-Eintrag. Hinweis: Das Kriterium verlangt kein Ablehnungsschreiben (laut Anmerkung später in der UI); der frühere Blocker-Hinweis bezog sich auf etwas, das im Kriterium nicht steht. Lücke: Test prüft Schadennummer nur als Eingabe.

> Die Ablehnung ist kein Fehler, sondern ein normales Ergebnis: Der `stage4`-Block wird erstellt mit `settlementDecision = "Ablehnung"` und der Grund wird in `rejectionReason` aus der Deckungsprüfung dokumentiert. Das Ablehnungsschreiben (mit Schadennummer, Begründung und Widerspruchsfrist) wird später in der UI erzeugt.

### T4-REQ-004: Freigabegrenze bei 10.000 €

- **User Story:** Als Reguliererin möchte ich Vorgänge bis 10.000 € allein freigeben können, darüber braucht es eine Kollegin, damit die Freigabe bei höheren Beträgen doppelt geprüft ist.
- **Akzeptanzkriterien:**
  1. Gegeben: Betrag nach Selbstbehalt ist 2.090 € (≤ 10.000 €). Wenn: Ich den Vorgang reguliere. Dann: Status wird „reguliert", Zahlung wird angewiesen.
  2. Gegeben: Betrag nach Selbstbehalt ist 12.500 € (> 10.000 €). Wenn: Ich den Vorgang reguliere. Dann: Status wird „in Freigabe" (nicht direkt bezahlt).
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2 Tests). Mit abgewandelten Beträgen (2.090, 10.000, 10.000,01, 12.500, 50.000) an Standard- und Grenzfall geprüft: bis 10.000 Zahlung mit Betrag, darüber 'in Freigabe'; je ein Verlaufseintrag; Konformität Stufe 4 grün. Lücke: bei 'in Freigabe' wird der vorgelegte Betrag nicht eingetragen, obwohl der Contract das erlaubt; kein Test deckt die Grenze 10.000,01 ab.

### T4-REQ-005: Ablehnungsschreiben bei 0 € nach Selbstbehalt

- **User Story:** Als Reguliererin möchte ich bei einer Ablehnung (Betrag 0 €) automatisch ein Schreiben erstellen, damit der Versicherungsnehmer weiß, warum sein Schaden nicht übernommen wird und innerhalb welcher Zeit er Widerspruch einlegen kann.
- **Akzeptanzkriterien:**
  1. Gegeben: Betrag nach Selbstbehalt ist 0 €, Schadennummer ist SCH-2026-00103, Grund aus der Deckungsprüfung ist "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." Wenn: Ich den Vorgang reguliere. Dann: Das System erstellt ein Ablehnungsschreiben, das die Schadennummer, den Grund in verständlicher Sprache und den Hinweis enthält, dass der Versicherungsnehmer innerhalb von 1 Monat Widerspruch einlegen kann.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-005: 3 Tests grün; Frist-Prüfung jetzt verbindlich (1 Monat Pflicht, 2 Wochen/14 Tage/3 Monate ausgeschlossen). Mit geänderter Schadennummer und anderem Grund an Ablehnungskandidat geprüft: Schreiben übernimmt beides, Frist 1 Monat, ein Verlaufseintrag. Standardfall erzeugt kein Schreiben. pnpm conformance 4 grün. Lücke: Regex-Prüfung der Frist würde z. B. '21 Monat' akzeptieren; Anrede und Absender fest, vom Kriterium nicht verlangt.

### T4-REQ-006: Zurück zur Bewertung, wenn sie vorläufig ist

- **User Story:** Als Reguliererin möchte ich einen Vorgang an die Bewertung zurückgeben, wenn diese noch vorläufig ist, damit sie nachbessern kann und wir dann zu einer endgültigen Entscheidung kommen.
- **Akzeptanzkriterien:**
  1. Gegeben: Bewertung ist noch vorläufig (provisional ist true), Betrag ist 1.500 € vor Selbstbehalt. Wenn: Ich den Vorgang reguliere. Dann: Der Vorgang wird nicht bezahlt und nicht abgelehnt, sondern mit Fehlercode „RUECKGABE_BEWERTUNG" zurückgegeben.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts packages/stage4/src/provisional.test.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-006 grün (2 Tests). Quellcode gelesen: Rückgabe hängt am Feld 'vorläufig' der Eingabe, Fehlercode wie gefordert. Mit allen drei Musterakten 3-4 jeweils vorläufig ja/nein durchgespielt: ja ergibt RUECKGABE_BEWERTUNG ohne Entscheidung, nein ergibt wie bisher Zahlung bzw. Ablehnung. pnpm conformance 4 grün, ein Trace-Eintrag. Lücke: Test prüft 'vorläufig fehlt' nicht, vom Kriterium nicht verlangt.

## Offene Fragen an die Fachperson

- An wen werden die Bestätigungen oder Absagen der Regulierungen verschickt?
