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

### T4-REQ-001: Zahlung im Standardfall freigeben

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Schaden mit vollständiger Deckung, abgeschlossener Bewertung und positivem Betrag vermerken und freigeben, damit der Versicherungsnehmer die bewertete Summe erhält und der Fall abgeschlossen ist.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden mit Deckungsentscheidung „gedeckt", abgeschlossener (nicht vorläufiger) Bewertung, bewerteter Betrag 2.090 € wie SCH-2026-00101 und der Anspruchsteller (claimant) aus stage1 mit Name und Kontakt, wenn die Regulierung diesen Fall bearbeitet, dann wird der Akte ein stage4-Block mit settlementDecision „Zahlung" und payoutAmount 2.090 € hinzugefügt.
  2. Gegeben dieser stage4-Block wurde hinzugefügt, wenn der Vorgang abgeschlossen wird, dann wird ein neuer Eintrag im Trace mit stage 4, action „reguliert" und einer Notiz hinzugefügt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2 von 2). Betrag abgewandelt (777,50 statt 2.090): Auszahlung und Notiz folgen dem Betrag. Konformität Stage 4 grün (ein Trace-Eintrag, nur stage4-Block). Lücken: Entscheidung 'Zahlung' ist fest, auch bei nicht gedeckt oder vorläufig, und fehlender Betrag ergibt still 0 – das regeln Grenz- und Ablehnungsfall später. Test prüft Betrag nur mit abgewandeltem Wert, nicht den Fixture-Wert 2.090.

### T4-REQ-002: Zahlung unter Vorbehalt freigeben

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Schaden mit Deckung unter Vorbehalt, abgeschlossener Bewertung und positivem Betrag freigeben, damit der Versicherungsnehmer die bewertete Summe erhält, während der Vorbehalt dokumentiert bleibt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden mit Deckungsentscheidung „unter Vorbehalt", abgeschlossener (nicht vorläufiger) Bewertung, bewerteter Betrag 1.250 € wie SCH-2026-00102 und der Anspruchsteller (claimant) aus stage1 mit Name und Kontakt, wenn die Regulierung diesen Fall bearbeitet, dann wird der Akte ein stage4-Block mit settlementDecision „Zahlung" und payoutAmount 1.250 € hinzugefügt.
  2. Gegeben dieser stage4-Block wurde hinzugefügt und die ursprüngliche Deckungsentscheidung war „unter Vorbehalt", wenn der Vorgang abgeschlossen wird, dann wird die Vorbehalt-Notiz aus stage2.reasoning im stage4-Block dokumentiert.
  3. Gegeben dieser stage4-Block wurde hinzugefügt, wenn der Vorgang abgeschlossen wird, dann wird ein neuer Eintrag im Trace mit stage 4, action „reguliert" und einer Notiz hinzugefügt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3 von 3). Grenzfall-Akte mit abgewandeltem Betrag, Begründung und Deckungsentscheidung durchgespielt: Auszahlung und Vorbehalt-Notiz folgen der Eingabe, bei 'gedeckt' entfällt die Notiz. Konformität Stage 4 grün, ein Trace-Eintrag. Lücken: Entscheidung 'Zahlung' ist fest (Ablehnung/vorläufig regeln spätere Anforderungen), fehlender Betrag ergibt still 0, Trace-Notiz erwähnt den Vorbehalt nicht (nicht gefordert).

### T4-REQ-003: Schaden ablehnen bei fehlender Deckung

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Schaden ablehnen, wenn die Deckungsprüfung „nicht gedeckt" entschieden hat, damit der Versicherungsnehmer ein nachvollziehbares Ablehnungsschreiben erhält und der Fall korrekt abgeschlossen wird, ohne dass eine Auszahlung erfolgt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden mit Deckungsentscheidung „nicht gedeckt", Begründung „Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung." wie SCH-2026-00103 und Anspruchsteller aus stage1 mit Name und Kontakt, wenn die Regulierung diesen Fall bearbeitet, dann wird der Akte ein stage4-Block mit settlementDecision „Ablehnung" hinzugefügt und payoutAmount bleibt 0 €.
  2. Gegeben dieser stage4-Block mit Deckungsentscheidung „nicht gedeckt", wenn der Vorgang abgeschlossen wird, dann wird das vollständige Ablehnungsschreiben im Feld rejectionLetter gespeichert, enthält dynamisch die Schadennummer aus claimId, die Begründung aus stage2.reasoning in Kundensprache und den Hinweis auf die einmonatige Widerspruchsfrist.
  3. Gegeben dieser stage4-Block wurde hinzugefügt, wenn der Vorgang abgeschlossen wird, dann wird ein neuer Eintrag im Trace mit stage 4, action „reguliert" und einer Notiz hinzugefügt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, 2026-11-27: Tests grün (3 von 3). Konformität Stage 4 grün für alle drei Akten, Feld rejectionLetter ist jetzt im Vertrag. Abgewandelt (andere Schadennummer, andere Begründung): Schreiben folgt beiden Angaben; Auszahlung bleibt 0 auch bei Betrag 500 in der Akte. Lücken: Test prüft die Frist nur über das Wort 'Monat' und die Begründung wird unverändert übernommen (keine Umformulierung); bei fehlender Begründung steht fester Ersatztext 'Keine Deckung.'; Ablehnung wird nur nach Deckungsentscheidung entschieden.

> Die Begründung im Ablehnungsschreiben muss für den Kunden verständlich formuliert sein, nicht in Juristendeutsch.

### T4-REQ-004: Sachbearbeiter:in beibehalten

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich die Zuweisung eines Sachbearbeiters, die die Oberfläche vorgenommen hat, erhalten, damit nachverfolgbar bleibt, wer den Fall bearbeitet.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden mit stage4.assignedTo „Maria Schmidt" (von der Oberfläche vorgesetzt), Deckungsentscheidung „gedeckt", abgeschlossener Bewertung, bewerteter Betrag 2.090 € wie SCH-2026-00101, wenn die Regulierung diesen Fall bearbeitet, dann bleibt assignedTo im stage4-Block „Maria Schmidt" erhalten und wird nicht überschrieben.
  2. Gegeben ein Schaden ohne stage4.assignedTo (nicht von der Oberfläche zugewiesen), wie SCH-2026-00101, wenn die Regulierung diesen Fall bearbeitet, dann bleibt assignedTo im stage4-Block leer.
  3. Gegeben ein Schaden mit stage4.assignedTo „Klaus Meyer", Deckungsentscheidung „nicht gedeckt", wenn die Regulierung diesen Fall bearbeitet und ablehnt, dann wird assignedTo „Klaus Meyer" im stage4-Block beibehalten.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T4-REQ-004 grün (3 Tests, prüfen konkrete Namen). Mit Musterakten 3-4 und anderem Namen (Anna X) bzw. ohne Zuweisung gegengeprüft: Name bleibt im stage4-Block erhalten bei Zahlung, Vorbehalt und Ablehnung, ohne Zuweisung bleibt das Feld leer, genau ein Trace-Eintrag. pnpm conformance 4 grün. Der frühere Blocker (Lesen von oberster Ebene) ist behoben, der Code liest stage4.assignedTo.

> Die Oberfläche (Station 5) speichert den Namen direkt in `stage4.assignedTo`; die Regulierung liest von dort und behält den Wert bei.

### T4-REQ-005: Fehlhafte oder vorläufige Bewertung zur Überprüfung zurückschicken

- **User Story:** Als Sachbearbeiter:in in der Regulierung möchte ich einen Schaden zur Bewertung zurückschicken, wenn die Bewertung noch vorläufig ist oder der Auszahlungsbetrag fehlerhaft aussieht, damit die Bewertung die Zahlen nochmal überprüft, bevor der Fall abgeschlossen wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Schaden wie SCH-2026-00101 mit abgeschlossener Bewertung und Betrag 2.090 €, aber die Bewertung ist als vorläufig markiert (provisional: true), wenn die Regulierung diesen Fall bearbeitet, dann wird der Akte kein stage4-Block hinzugefügt, stattdessen wird der Vorgang mit error.code „RUECKGABE_BEWERTUNG" und Grund „Bewertung ist noch vorläufig" abgebrochen und im Trace als „abgebrochen" notiert.
  2. Gegeben ein Schaden mit bewerteter Betrag, der null oder fehlend ist (nicht weil der Selbstbehalt größer war, sondern weil die Bewertung keinen Betrag geliefert hat), wenn die Regulierung diesen Fall bearbeitet, dann wird der Akte kein stage4-Block hinzugefügt, stattdessen wird der Vorgang mit error.code „RUECKGABE_BEWERTUNG" und Grund „Auszahlungsbetrag fehlerhaft" abgebrochen und im Trace als „abgebrochen" notiert.
  3. Gegeben ein Schaden mit bewerteter Betrag von −500 € (negativer Betrag), wenn die Regulierung diesen Fall bearbeitet, dann wird der Akte kein stage4-Block hinzugefügt, stattdessen wird der Vorgang mit error.code „RUECKGABE_BEWERTUNG" und Grund „Auszahlungsbetrag fehlerhaft" abgebrochen und im Trace als „abgebrochen" notiert.
- **Status:** offen
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** –
- **Verifiziert:** –

## Offene Fragen an die Fachperson

- 
