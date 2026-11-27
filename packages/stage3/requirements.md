# Anforderungen Task 3: Schadenbewertung

Ermittelt die Höhe des ersatzfähigen Schadens.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T3-REQ-NNN`, fortlaufend ab `T3-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T3-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T3-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T3-REQ-001: Selbstbehalt von Kostenvoranschlag abziehen

- **User Story:** Als Schadenbewerterin möchte ich, dass das Programm automatisch den Selbstbehalt vom Kostenvoranschlag abzieht, damit ich die ersatzfähige Höhe schnell sehe.
- **Akzeptanzkriterien:**
  1. Gegeben: eine Akte mit Kostenvoranschlag 2.340 € und Selbstbehalt 250 €
  2. Wenn: das Programm die Akte bewertet
  3. Dann: zeigt es den Betrag nach Abzug des Selbstbehalts (2.090 €)
  4. Und: der Betrag darf nicht unter 0 € fallen
- **Status:** verifiziert
- **Quelle:** Interview
- **Umgesetzt in:** packages/stage3/src/index.ts packages/stage3/src/index.test.ts
- **Verifiziert:** 2026-11-27, Tests grün (4/4). Mit abgewandelten Werten gerechnet (777/0, 5000/300, 1234,50/250 ergibt 777, 4700, 984,50): Betrag kommt aus der Akte, Untergrenze 0 € greift. Standardfall-Akte ergibt 2.090 €, ein Trace-Eintrag, Stufe 4. Lücken: Grenzfall (ohne Kostenvoranschlag) und Ablehnungskandidat (nicht gedeckt) lässt die Stage unverändert, daher meldet pnpm conformance 3 dort fehlenden Block/Trace; das regeln spätere Anforderungen. Ein Kostenvoranschlag von genau 0 € wird ebenfalls nicht bewertet.

### T3-REQ-002: Schmerzensgeld mit Quote und Selbstbehalt abrechnen

- **User Story:** Als Schadenbewerterin möchte ich, dass das Programm bei Personenschäden automatisch die Haftungsquote und den Selbstbehalt berücksichtigt, damit ich die korrekte Ersatzleistung schnell sehe.
- **Akzeptanzkriterien:**
  1. Gegeben: eine Akte mit Schmerzensgeld 500 €, Haftungsquote 50 % (wegen Winterdienst), Selbstbehalt 250 €
  2. Wenn: das Programm die Akte bewertet
  3. Dann: zeigt es die Rechnung 500 € × 50 % = 250 € – 250 € SB = 0 € an
  4. Und: der Betrag darf nicht unter 0 € fallen
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts packages/stage3/src/claim.ts
- **Verifiziert:** nein, 2026-11-27: Die 50 % Haftungsquote sind als Standardwert fest im Programm eingetragen: Ohne Quote in der Akte wird immer mit 50 % gerechnet, auch wenn kein Winterdienst-Hinweis vorliegt oder die Akte 'gedeckt' ist (Abwandlung: 1000 € ohne Hinweis, SB 100 € ergibt weiterhin 400 €, packages/stage3/src/index.ts, 'liabilityQuota ?? 0.5'). Die Tests setzen nie eine Quote und prüfen nur den 50-%-Fall, sodass der feste Wert unentdeckt bleibt. Außerdem schlägt pnpm conformance 3 bei 2-3/grenzfall fehl (kein stage3-Block, kein Trace-Eintrag).

## Offene Fragen an die Fachperson

- 
