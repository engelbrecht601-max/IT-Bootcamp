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
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts packages/stage2/src/coverage.test.ts
- **Verifiziert:** 2026-11-27, Tests grün (2 von 2). Mit abgewandelten Akten gegengeprüft: anderes Meldedatum (3 Monate, 11 Monate) ändert Begründung und Entscheidung; Meldung innerhalb von zwei Monaten bleibt gedeckt; Glatteis/gestürzt, vereister Gehweg und Schneelast liefern den Winterdienst-Hinweis, Nachbar-Autoschaden ohne Winterbezug nicht. Selbstbehalt kommt aus dem Vertragsbestand. Der frühere Blocker (Glatteis nicht erkannt) ließ sich nicht nachstellen. conformance 2 grün. Lücken: Winter-Erkennung per Stichwörter (für Prototyp akzeptiert); Schwelle 60 Tage fest; Test 2 prüft Hinweis nur bedingt.

### T2-REQ-003: Eigenschaden ablehnen

- **User Story:** Als Sachbearbeiter:in in der Deckungsprüfung möchte ich einen Eigenschaden (Schaden an einer vom Versicherungsnehmer selbst genutzten Wohnung) erkennen und mit „nicht gedeckt" ablehnen, damit die Bewertung weiß, dass diese Police nicht greift.
- **Akzeptanzkriterien:**
  1. Gegeben die Musterakte mit Vertrag GH-4712390, wenn ein Schaden am 2026-10-28 gemeldet wird und die Beschreibung anzeigt, dass Wasser in die „vom Eigentümer selbst genutzte Einliegerwohnung" gelaufen ist, dann entscheide ich **"nicht gedeckt"** mit Begründung zum Eigenschaden und gebe Selbstbehalt 250 € weiter.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (2), Musterakte und abgewandelter Fall; Probe mit geänderter Beschreibung (Nachbar ohne Eigennutzung) wird gedeckt, anderer Vertrag/Datum ändert Ergebnis korrekt; Selbstbehalt kommt aus Vertragsbestand; conformance 2 grün. Lücke: Erkennung nur über Stichworte (z. B. 'selbst genutzte', 'eigennutz'), andere Formulierungen wie 'selbst bewohnt' werden nicht erkannt; alle Verträge haben 250 €, daher ist der Selbstbehalt nicht unterscheidbar.

## Offene Fragen an die Fachperson

- 
