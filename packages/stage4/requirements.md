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
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage4/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Ist in der Akte kein Name des Anspruchstellers hinterlegt, trägt die Regulierung einen erfundenen Empfänger 'Anspruchsteller' ein und gibt die Zahlung trotzdem frei (packages/stage4/src/index.ts, Zeilen mit '|| "Anspruchsteller"'); Beleg: Name auf leer gesetzt ergibt recipient 'Anspruchsteller'. Kein Test deckt das ab. Außerdem meldet pnpm conformance 4 nur 'noch nicht implementiert', die Envelope-Regeln konnten nicht bestätigt werden.

## Offene Fragen an die Fachperson

- 
