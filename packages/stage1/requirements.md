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

### T1-REQ-001: Fünf wesentliche Daten erfassen

- **User Story:** Als Sachbearbeiter:in möchte ich die fünf wesentlichen Daten aus einer Meldung erfassen, damit der Vorgang anlegt ist.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung mit Versicherungsscheinnummer "gh 4711023", Schadentag "1.11.2026", Beschreibung "Dachziegel fällt auf Auto", Name "Jonas Albers" und Schadensart "Sachschaden", wenn die Meldung verarbeitet wird, dann werden alle fünf Daten im `stage1`-Block gespeichert.
  2. Gegeben eine Meldung ohne Schadensart, wenn die Meldung verarbeitet wird, dann bleibt `damageType` leer, und die Sachbearbeitung wird benachrichtigt, dass dieser Fall Klassifizierung braucht.
  3. Gegeben die rohen Daten "gh 4711023", "1.11.2026" und "Sachschaden", wenn die Meldung verarbeitet wird, dann werden die Daten normalisiert (z. B. "GH-4711023", "2026-11-01", "Sachschaden").
- **Status:** spezifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Ohne Schadensart verletzt die Stage den Contract (damageType ist Pflichtfeld, Conformance 3 von 3 rot, z. B. Musterakte Standardfall ohne Schadensart in der Meldung); die Benachrichtigung der Sachbearbeitung steht nur als Hilfsfeld requiresClassification da, nicht im Verlauf, und kein Test prüft sie.

> Die Benachrichtigung wird als Hilfsfeld `requiresClassification` umgesetzt, nicht als Trace-Eintrag oder Note.

## Offene Fragen an die Fachperson

- 
