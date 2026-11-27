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

### T2-REQ-001: Versicherungsschutz prüfen

- **User Story:** Als Sachbearbeiter:in in der Deckungsprüfung möchte ich überprüfen, ob die Police zum Zeitpunkt des Schadens gültig war und den Schaden prüfen, damit ich entscheiden kann, ob der Versicherungsschutz greift.
- **Akzeptanzkriterien:**
  1. Gegeben die Musterakte mit Vertrag GH-4711023 (seit 2019-03-01, läuft noch), wenn ein Schaden am 2026-11-01 gemeldet wird und die Beschreibung ein Drittschaden-Stichwort wie „Auto", „Nachbar" oder „anderer" enthält, dann entscheide ich **"gedeckt"** mit Begründung und gebe Selbstbehalt 250 € weiter.

> **Prototyp-Anmerkung:** Drittschaden wird derzeit über Keywords erkannt. Später kann das durch explizite Feldprüfungen verfeinert werden.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün, Verträge aus stammdaten/vertragsbestand.json, Selbstbehalt nur bei aktiven Verträgen. Drittschaden-Erkennung via Keywords für Prototyp akzeptiert.

### T2-REQ-002: Spätmeldung erkannt und unter Vorbehalt kennzeichnen

- **User Story:** Als Sachbearbeiter:in möchte ich eine Spätmeldung erkennen, damit ich die Deckung unter Vorbehalt kennzeichne und die Bewertung das Risiko prüft.
- **Akzeptanzkriterien:**
  1. Gegeben der Schaden war am 2025-12-19, Vertrag GH-4711587 (seit 2021-01-15, läuft noch), wenn die Meldung erst am 2026-11-04 ankommt (rund elf Monate später), dann entscheide ich **"unter Vorbehalt"** mit Begründung zur Obliegenheitsverletzung und gebe Selbstbehalt 250 € und einen Hinweis zum Winterdienst weiter.
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts packages/stage2/src/claim.ts
- **Verifiziert:** nein, 2026-11-27: Der Winterdienst-Hinweis kommt nur bei bestimmten Stichwörtern: Ein Paketzusteller, der im Winter auf dem vereisten Gehweg gestürzt ist, bekommt ohne die Wörter Winterdienst oder Sturz/Schnee keinen Hinweis (Beleg: abgewandelte Akte, hints leer; Wortgrenzen-Suche in packages/stage2/src/index.ts, isWinterServiceCase, trifft 'vereist' und 'gestürzt' nicht). Der Test prüft nur, dass das Wort Winterdienst vorkommt, und es gibt keinen Test, dass bei einer Spätmeldung ohne Winterbezug kein Hinweis erscheint.

## Offene Fragen an die Fachperson

- 
