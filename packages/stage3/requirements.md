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
  1. Gegeben: eine Akte mit Schmerzensgeld 500 €, Haftungsquote 50 %, Selbstbehalt 250 €
  2. Wenn: das Programm die Akte bewertet
  3. Dann: zeigt es die Rechnung 500 € × 50 % = 250 € – 250 € SB = 0 € an
  4. Und: der Betrag darf nicht unter 0 € fallen
  5. Gegeben: eine Akte mit Schmerzensgeld 1000 €, aber ohne Haftungsquote, Selbstbehalt 100 €
  6. Wenn: das Programm die Akte bewertet
  7. Dann: zeigt es die Rechnung 1000 € × 100 % = 1000 € – 100 € SB = 900 € an
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27, Präzisierung vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts packages/stage3/src/index.test.ts
- **Verifiziert:** 2026-11-27, Tests grün (11). Mit abgewandelten Akten geprüft: 500 €/50 %/SB 250 ergibt 0 €; 1000 € ohne Quote/SB 100 ergibt 900 € (auch bei Deckung unter Vorbehalt, der frühere Fehler mit erfundener 50-%-Quote ist behoben); 3000 €/30 %/SB 150 ergibt 750 €. Rechnungstext und ein Trace-Eintrag stimmen. Lücke: Die Grenzfall-Akte (Personenschaden ohne Schmerzensgeld-Betrag) wird unverändert durchgereicht, daher meldet pnpm conformance 3 dort einen Verstoß (kein Trace, kein Block, Stufe bleibt 3); das regelt diese Anforderung nicht, muss aber in einer späteren geklärt werden.

### T3-REQ-003: Ablehnungsgründe prüfen

- **User Story:** Als Schadenbewerterin möchte ich feststellen, wenn der Schaden nicht gedeckt ist oder wenn mir der Kostenvoranschlag fehlt, damit ich die Akte mit dem passenden Hinweis zurückweise statt sie zu bewerten.
- **Akzeptanzkriterien:**
  1. Gegeben: Sachschaden ohne Kostenvoranschlag. Wenn ich die Akte bewerte, dann gebe ich sie zurück mit „Kostenvoranschlag fehlt, beim Anspruchsteller nachfordern".
  2. Gegeben: Sachschaden mit Kostenvoranschlag, aber coverageDecision „nicht gedeckt". Wenn ich die Akte bewerte, dann zeige ich Betrag 0 € und „keine Bewertung mangels Deckung".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-003: 3 Tests grün. Code gelesen: Rückweisung ohne Kostenvoranschlag setzt jetzt stage, code, message und hängt einen Verlaufseintrag an (früherer Blocker behoben). Abgewandelte Eingaben (anderer Betrag/Selbstbehalt, Schadenart Personenschaden, gedeckt ohne KVA) liefern erwartete Ergebnisse; nicht gedeckt gibt 0 € und den Grund. conformance 3: Musterakte Grenzfall (Personenschaden, unter Vorbehalt) schlägt fehl, gehört aber nicht zu dieser Anforderung. Lücke: Test 1 prüft nur den Meldungstext, nicht Stufe/Code/Verlauf.

### T3-REQ-004: Hohe Kostenvoranschläge als vorläufig bewerten

- **User Story:** Als Schadenbewerterin möchte ich, dass das Programm bei hohen Kostenvoranschlägen die Bewertung als vorläufig kennzeichnet und notiert, dass ein Gutachter beauftragt wird, damit wir bei großen Forderungen nicht leichtfertig zahlen.
- **Akzeptanzkriterien:**
  1. Gegeben: eine Akte mit Sachschaden, Kostenvoranschlag 8.900 € (über 5.000 €), Selbstbehalt 250 €
  2. Wenn: das Programm die Akte bewertet
  3. Dann: berechnet es die Ersatzleistung (8.650 €), markiert den Betrag als vorläufig und notiert „Gutachter beauftragt"
- **Status:** offen
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** –
- **Verifiziert:** –

## Offene Fragen an die Fachperson

- 
