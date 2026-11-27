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

### T4-REQ-001: Freigabe eines Falles bis 10.000€

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Fall mit korrekter Deckung und abgeschlossener Bewertung bis 10.000€ allein freigeben und dabei festhalten, wer das Geld bekommt, damit der Vorgang abgeschlossen ist.
- **Akzeptanzkriterien:**
  1. Gegeben ein Fall (SCH-2026-00101) mit Deckung "gedeckt", Bewertung abgeschlossen (nicht vorläufig), bewerteter Betrag 2.090€; Wenn die Regulierung den Fall prüft; Dann wird der Fall mit Ergebnis "Zahlung" freigegeben und es ist dokumentiert, dass Jonas Albers das Geld bekommt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3). Mit abgewandelten Akten geprüft: anderer Name wird übernommen (Eva Muster), anderer Betrag (10.000 wird gezahlt, 10.000,01 abgelehnt), vorläufige Bewertung, nicht gedeckt und fehlende Bewertung werden nicht freigegeben, leerer Name führt zu Abbruch statt erfundenem Empfänger (früherer Blocker behoben; der Ersatztext 'Anspruchsteller' im Code ist nicht mehr erreichbar). Lücken: fehlt das Feld 'vorläufig' ganz, wird freigegeben; ein Name nur aus Leerzeichen wird akzeptiert; keine Tests für Betragsgrenze/vorläufig/nicht gedeckt. pnpm conformance 4 meldet nur 'noch nicht implementiert', weil Grenz- und Ablehnungsakte erst spätere Anforderungen betreffen; Standardfall schreibt nur stage4 und hängt genau einen Trace-Eintrag an.

### T4-REQ-002: Zahlung bei "unter Vorbehalt"

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Fall mit Deckung "unter Vorbehalt", abgeschlossener Bewertung und bewerteter Betrag über 0€ automatisch freigeben, damit auch schwierige Fälle zeitnah abgeschlossen werden.
- **Akzeptanzkriterien:**
  1. Gegeben ein Fall (SCH-2026-00102) mit Deckung "unter Vorbehalt", Bewertung abgeschlossen (nicht vorläufig), bewerteter Betrag 1.250€; Wenn die Regulierung den Fall prüft; Dann wird der Fall mit Ergebnis "Zahlung" freigegeben.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-002: 3 Tests grün (Musterakte 00102: 1.250 Euro, Empfänger Emre Yıldız; anderer Betrag 3.500; anderer Name Eva Muster). Mit abgewandelten Akten geprüft: Betrag 0, vorläufige Bewertung, 'nicht gedeckt' und leerer Name führen zu Abbruch; Betrag 50.000 wird gezahlt (laut Anforderung ohne Obergrenze); Name kommt aus der Akte, Ergebnis ändert sich mit der Eingabe; genau ein Trace-Eintrag. Lücken: fehlt das Feld 'vorläufig', wird freigegeben; Name nur aus Leerzeichen wird akzeptiert; keine eigenen Tests für Betrag 0, vorläufig, nicht gedeckt. pnpm conformance 4 meldet nur 'noch nicht implementiert' (Grenz-/Ablehnungsakte betreffen spätere Anforderungen).

### T4-REQ-003: Ablehnung eines nicht gedeckten Falles

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen nicht gedeckten Fall ablehnen und den Versicherungsnehmer benachrichtigen, damit die Ablehnung dokumentiert und nachvollziehbar ist.
- **Akzeptanzkriterien:**
  1. Gegeben Schaden SCH-2026-00103 mit coverageDecision "nicht gedeckt"; Wenn die Regulierung prüft; Dann ist settlementDecision "Ablehnung".
  2. Gegeben Schaden SCH-2026-00103 mit Ablehnung; Wenn die Regulierung die Akte bearbeitet; Dann ist stage4.rejectionLetter gespeichert und enthält die Schadennummer, die Begründung aus stage2.reasoning (in Kundensprache) und einen Hinweis auf das Widerspruchsrecht (mindestens einen Monat).
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-003: 6 Tests gruen. pnpm conformance 4 gruen. Abgewandelte Laeufe (andere Schadennummer und Begruendung -> Brief passt sich an; gedeckt -> keine Ablehnung; fehlende Begruendung -> Fehler statt erfundenem Grund; ein Trace-Eintrag). Frueherer Blocker (erfundener Grund) ist behoben. Kleinigkeit: Brief enthaelt doppelten Punkt nach der Begruendung; Kundensprache nur soweit stage2 sie liefert.

### T4-REQ-004: Zurückgabe bei vorläufiger Bewertung

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Fall mit vorläufiger Bewertung nicht freigeben, sondern an die Schadenbewertung zurückgeben, damit die Daten vollständig erfasst werden, bevor wir zahlen.
- **Akzeptanzkriterien:**
  1. Gegeben ein Fall (SCH-2026-00102) mit Deckung "unter Vorbehalt", bewerteter Betrag 1.250€, aber Bewertung noch vorläufig; Wenn die Regulierung den Fall prüft; Dann wird der Fall nicht freigegeben, sondern an die Schadenbewertung zurückgegeben.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2/2), conformance 4 grün. Gegenprobe mit Grenzfall-Akte: vorläufig=true -> Fehler RUECKGABE_BEWERTUNG, kein Abschlussblock, genau ein Trace-Eintrag 'abgebrochen'; vorläufig=false oder fehlend -> normale Zahlung. Lücke: Tests prüfen nicht, dass meta.currentStage unverändert bleibt und genau ein Trace-Eintrag angehängt wird; Fixture-Akte ist selbst nicht vorläufig, Test setzt es.

> Bei vorläufiger Bewertung wird kein `stage4` Block erstellt, sondern nur ein `error` Block mit Code `RUECKGABA_BEWERTUNG` und ein Trace-Eintrag mit Action `abgebrochen`. `meta.currentStage` wird nicht aktualisiert.

### T4-REQ-005: Doppelverarbeitung verhindern

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich sicherstellen, dass eine Akte, die bereits reguliert wurde, nicht nochmal verarbeitet werden kann, damit die Integrität der Entscheidung gewährleistet ist.
- **Akzeptanzkriterien:**
  1. Gegeben ein Fall (SCH-2026-00101) mit einem bestehenden `stage4` Block; Wenn die Regulierung den Fall verarbeitet; Dann wird ein Fehler zurückgegeben und kein neuer `stage4` Block erstellt.
  2. Gegeben ein Fall ohne `stage4` Block; Wenn die Regulierung den Fall verarbeitet; Dann wird normal ein `stage4` Block erstellt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-005 grün (3 Tests, prüfen jetzt Fehlertext Doppelverarbeitung, unveränderten stage4-Block und unveränderten Verlauf). pnpm conformance 4 grün. Gegenprobe mit abgeänderter Akte (andere Schadennummer, Name, Betrag 777): Fehler bei vorhandenem Block ohne Änderung; ohne Block entsteht Zahlung 777 an den neuen Namen mit genau einem Verlaufseintrag. Keine festen Werte gefunden.

### T4-REQ-006: Regress dokumentieren

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich dokumentieren, wenn Regress gegenüber Dritten geprüft werden muss (z.B. weil ein Service wie Winterdienst vertraglich auf die Mieter übertragen war), damit wir den Betrag von der richtigen Person zurückfordern können.
- **Akzeptanzkriterien:**
  1. Gegeben ein Fall (SCH-2026-00102) mit Deckung "unter Vorbehalt", bewerteter Betrag 1.250€, und stage2.hints enthält Hinweis auf übertragenes Winterdienstes; Wenn die Regulierung den Fall prüft; Dann wird dokumentiert, dass Regress gegenüber den Mietern zu prüfen ist.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-006 grün (3 Tests); pnpm conformance 4 grün. Gegenprobe mit abgewandelten Hinweisen: Regress Mieter nur, wenn der Hinweis Übertragung und Mieter nennt; Hausverwaltung/Hausmeisterdienst übertragen, 'Mieter wohnt im 2. OG', 'Rohrbruch durch Mieter' ergeben keinen Regress (frühere Blocker-Feststellung ist behoben). Lücken: Gegenfall mit Mieter-Hinweis ohne Übertragung nicht im Test; Regress-Empfänger ist nur 'Mieter' (andere Dritte nicht abgedeckt, vom Kriterium nicht verlangt).

## Offene Fragen an die Fachperson

- 
