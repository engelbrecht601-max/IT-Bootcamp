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

### T1-REQ-001: Meldung mit erforderlichen Daten verarbeiten und prüfen

- **User Story:** Als Sachbearbeiter:in möchte ich eine Meldung mit den fünf erforderlichen Daten verarbeiten, prüfen und speichern, damit die Deckungsprüfung die Akte weiter bearbeiten kann.
- **Akzeptanzkriterien:**
  1. Gegeben eine vollständige Meldung mit gültiger Versicherungsscheinnummer (Format: GH-NNNNNNN), gültigem Schadentag (nicht in der Zukunft, nicht nach dem Meldungstag), Hergang, Anspruchsteller und Schadenart; wenn ich sie verarbeite, dann wird die Akte gespeichert und ist bereit zur Übergabe an die Deckungsprüfung.
  2. Gegeben eine Meldung mit genau sechs Monaten zwischen Schadentag und Meldungstag, wenn ich sie verarbeite, dann wird das nicht als Spätmeldung vermerkt.
  3. Gegeben eine Meldung mit mehr als sechs Monaten zwischen Schadentag und Meldungstag (z. B. sechs Monate und einen Tag), wenn ich sie verarbeite, dann wird das als Spätmeldung vermerkt.
  4. Gegeben eine Meldung von Versicherungsnehmer oder Hausverwaltung selbst, wenn ich sie verarbeite, dann wird das als möglicher Eigenschaden vermerkt.
  5. Gegeben eine Meldung mit ungültiger Versicherungsscheinnummer oder ungültigem Schadentag, wenn ich sie verarbeite, dann wird sie nicht angelegt.
- **Status:** umgesetzt
- **Quelle:** Interview vom 27.11.2026
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Umsetzung rechnet die Sechs-Monats-Grenze jetzt richtig (von mir mit abgewandelten Daten geprüft), aber die Tests fangen einen Fehler an dieser Grenze nicht: Der Test für genau sechs Monate nimmt 180 Tage, also vier Tage vor der Grenze, und der Test für Spätmeldung nutzt nur die Musterakte mit rund zehn Monaten. Der Tag 'sechs Monate und ein Tag' ist nicht getestet, eine falsche Umsetzung bliebe grün (packages/stage1/src/intake.test.ts, Kriterium 2 und 3).

## Offene Fragen an die Fachperson

- 
