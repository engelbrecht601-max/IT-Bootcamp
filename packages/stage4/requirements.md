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
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** –

## Offene Fragen an die Fachperson

- 
