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

### T2-REQ-001: Standardfall durchprüfen und freigeben

- **User Story:** Als Sachbearbeiter:in möchte ich einen Schaden in drei Schritten prüfen (Vertrag, Drittschaden, Meldung) und schnell zu einer klaren Entscheidung kommen.
- **Akzeptanzkriterien:**
  1. Gegeben ist ein Schaden mit Vertrag GH-4711023, Schadentag 01.11.2026, gemeldet am 03.11.2026, Auto des Nachbarn. Wenn die Deckungsprüfung läuft, dann prüft sie (1) dass der Vertrag am Schadentag bestand, (2) dass es ein Drittschaden ist, (3) dass die Meldung innerhalb von 6 Monaten kam, und gibt aus: coverageDecision „gedeckt".
  2. Gegeben ist ein Schaden mit unbekannter oder beendeter Vertragnummer, oder Schadentag vor Vertragsbeginn, oder kein Drittschaden, oder Meldung nach mehr als 180 Tagen. Wenn die Deckungsprüfung läuft, dann gibt sie aus: coverageDecision „nicht gedeckt".
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Die Prüfung auf Drittschaden schaut nur auf die Art der Sache, nicht auf den Eigentümer: Der Wasserschaden in der selbst genutzten Einliegerwohnung des Versicherungsnehmers (Musterakte 1-2 Ablehnungskandidat, Einbauküche/Parkett, GH-4712390) wird als gedeckt Drittschaden ausgegeben, erwartet ist nicht gedeckt (index.ts isThirdPartyDamage). Die Begründung behauptet Drittschaden, ohne Eigentümer zu prüfen. Zudem wird nach der Auslegung ein Eigenschaden nirgends erkannt, die Tests sichern diesen Fall nicht ab.

> **Auslegungsentscheidungen:**
> - Drittschaden: Die Sache muss fremdes Eigentum sein (z.B. Auto, Fenster oder Einrichtung des Nachbarn). Eigenschäden (Schäden an der Einliegerwohnung des Eigentümers selbst, an Gebäudeteilen des versicherten Hauses) sind nicht gedeckt. Personenschäden sind ausgeschlossen. Fenster des Nachbarn sind Drittschaden, wenn sie fremdes Eigentum sind.
> - Frist: Die sechsmonatige Meldungsfrist wird berechnet als 6 × 30 Tage = 180 Tage.
> - Ablehnung: Ist eine der Prüfungen nicht erfüllt (Vertrag fehlt, Vertrag nicht aktiv, kein Drittschaden, oder Meldung zu spät), wird die Entscheidung „nicht gedeckt" ausgegeben.

## Offene Fragen an die Fachperson

- 
