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
  1. Gegeben die Musterakte mit Vertrag GH-4711023 (seit 2019-03-01, läuft noch), wenn ein Schaden am 2026-11-01 gemeldet wird und ein Dachziegel auf das Auto des Nachbarn fällt (Drittschaden), dann entscheide ich **"gedeckt"** mit Begründung und gebe Selbstbehalt 250 € weiter.
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Vertragsdaten (Laufzeit, Selbstbehalt) stehen fest im Code statt im Vertragsbestand; bei unbekanntem Vertrag wird trotzdem 250 EUR Selbstbehalt ausgegeben, und ein Schaden am eigenen Auto des Versicherungsnehmers wird als Drittschaden gedeckt (Beleg: packages/stage2/src/index.ts Zeilen 5-10, 25-29; abgewandelte Eingabe lieferte deductible 250 bzw. gedeckt)

## Offene Fragen an die Fachperson

- 
