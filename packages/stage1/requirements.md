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
- **Status:** verifiziert
- **Quelle:** Interview vom 27.11.2026
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-001: 10 Tests grün. Tests decken jetzt auch die Grenze ab (genau 6 Monate = keine Spätmeldung, 6 Monate + 1 Tag = Spätmeldung). Mit abgewandelten Eingaben geprüft: 14.9./15.9./16.9., Jahreswechsel, deutsches Datum, ungültiges/fehlendes Datum, ungültige Scheinnummer, Versicherungsnehmer und Hausverwaltung als Melder (nur beim passenden Vertrag Eigenschaden), Personenschaden. Alle Ergebnisse folgen der Eingabe, nichts fest eingetragen. pnpm conformance 1 grün. Lücke: Monatsende-Fälle (z. B. 31.) und Zukunfts-Schadentag nur über Test mit morgigem Datum.

### T1-REQ-002: Schaden mit Verletzung und beschädigten Sachen erfassen

- **User Story:** Als Sachbearbeiter:in möchte ich einen Schaden erfassen, bei dem sowohl eine Person verletzt ist als auch Sachen beschädigt sind, damit die Bewertung alle Schadenpositionen berücksichtigen kann.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung, bei der ein Paketzusteller auf dem vereisten Gehweg stürzt, sich das Handgelenk bricht und sein Handy beschädigt wird; wenn ich sie erfasse, dann wird der Schaden als Personenschaden mit der Verletzung "Handgelenk gebrochen" und dem beschädigten Handy gespeichert.
- **Status:** verifiziert
- **Quelle:** Interview vom 27.11.2026
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-002 grün (1 Test). Abgewandelt geprüft: andere Verletzung und andere Gegenstände (Knöchel verstaucht, Brille und Jacke) erscheinen so im Ergebnis; ohne Verletzung kein Personenschaden; ohne Gegenstandsangabe keine Gegenstandsliste. Nichts fest eingetragen. pnpm conformance 1 grün. Lücke: Der Gegenstand wird nur aus einer eigenen Angabe zu beschädigten Gegenständen gelesen, nicht aus dem Freitext der Beschreibung; der Test ergänzt diese Angabe selbst.

### T1-REQ-003: Möglichen Eigenschaden erkennen und markieren

- **User Story:** Als Sachbearbeiter:in möchte ich erkennen, wenn die Hausverwaltung oder der Versicherungsnehmer selbst einen Schaden meldet, und das als möglichen Eigenschaden markieren, damit die Deckungsprüfung sofort weiß, dass eine Deckungsprüfung besonders wichtig ist.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung von der Hausverwaltung „Hausverwaltung Kramer & Söhne GbR" zur Police GH-4712390 (der Versicherungsnehmer ist Heinrich Kramer); wenn ich sie verarbeite, dann wird das als möglicher Eigenschaden markiert.
  2. Gegeben eine Meldung vom Versicherungsnehmer selbst zur selben Police; wenn ich sie verarbeite, dann wird das als möglicher Eigenschaden markiert.
  3. Gegeben eine Meldung von einem Dritten wie einem Anwalt zur selben Police; wenn ich sie verarbeite, dann wird das nicht als Eigenschaden markiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts (bereits in T1-REQ-001 implementiert)
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-003 grün (3 Tests, prüfen das Ergebnis, den Namen und den Hinweis Eigenschaden). Abgewandelt geprüft über alle vier Übungsverträge: Versicherungsnehmer und Hausverwaltung werden je Police markiert, Anwalt Emre Yıldız nicht, Heinrich Kramer auf fremder Police nicht, Hausverwaltung ohne Eintrag nie. Nichts fest eingetragen, Entscheidung kommt aus den Stammdaten. pnpm conformance 1 grün. Lücke: Namen werden nur ohne Rücksicht auf Groß-/Kleinschreibung verglichen, nicht bei anderer Schreibweise (z. B. Kramer, Heinrich).

### T1-REQ-004: Meldungen mit mehrdeutigen oder unvollständigen Schadendaten ablehnen

- **User Story:** Als Sachbearbeiter:in möchte ich Meldungen mit mehrdeutigen oder unvollständigen Schadendaten sofort ablehnen, damit nur valide Vorgänge angelegt werden.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung mit einem Schadentag ohne Jahr (z. B. "1.11"), wenn ich sie verarbeite, dann wird die Meldung nicht angelegt und erhält den Fehlercode UNVOLLSTAENDIGE_MELDUNG.
  2. Gegeben eine Meldung mit einem Schadentag ohne Tag (z. B. "11.2026"), wenn ich sie verarbeite, dann wird die Meldung nicht angelegt und erhält den Fehlercode UNVOLLSTAENDIGE_MELDUNG.
  3. Gegeben eine Meldung ohne Schadentag-Angabe, wenn ich sie verarbeite, dann wird die Meldung nicht angelegt und erhält den Fehlercode UNVOLLSTAENDIGE_MELDUNG.
  4. Gegeben eine Meldung mit einem Tag, der nicht existiert (z. B. "31.11.2026"), wenn ich sie verarbeite, dann wird die Meldung nicht angelegt und erhält den Fehlercode UNVOLLSTAENDIGE_MELDUNG.
  5. Gegeben eine Meldung mit einem Schadentag in zweistelligem Jahresformat (z. B. "01.11.26"), wenn ich sie verarbeite, dann wird die Meldung akzeptiert und das Jahr als 2026 interpretiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-004 grün (7 Tests, prüfen Fehlercode, kein Vorgang angelegt, Jahr 2026 bzw. 2025). Abgewandelt geprüft: 1.11, 11.2026, leer, 31.11.2026, 29.02.2026, 01.11.0026, 1.11.2026x, 01.11.226, 01.13.26 werden mit UNVOLLSTAENDIGE_MELDUNG abgelehnt; 01.11.26 wird 2026-11-01, 29.02.24 wird 2024-02-29. Der frühere Blocker (0026) ist behoben. pnpm conformance 1 grün. Lücke: Leerzeichen am Rand werden abgelehnt statt bereinigt.

### T1-REQ-005: Rückruf nicht möglich markieren

- **User Story:** Als Sachbearbeiter:in möchte ich erkennen, wenn ich den Anspruchsteller nicht erreichen kann, und das markieren, damit niemand vergeblich versucht, ihn anzurufen.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung, bei der der Anspruchsteller weder Telefonnummer noch E-Mail-Adresse hat; wenn ich sie verarbeite, dann wird das als „Rückruf nicht möglich" markiert.
  2. Gegeben eine Meldung mit Telefonnummer aber ohne E-Mail; wenn ich sie verarbeite, dann wird das nicht als „Rückruf nicht möglich" markiert.
  3. Gegeben eine Meldung mit E-Mail aber ohne Telefonnummer; wenn ich sie verarbeite, dann wird das nicht als „Rückruf nicht möglich" markiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-005 grün (3 Tests, prüfen den Wert true/false je Kriterium). pnpm conformance 1 grün. Abgewandelt: Kontakt fehlt, leer oder nur Leerzeichen gibt Rückruf nicht möglich; Telefonnummer oder E-Mail gibt nicht markiert; Wert kommt aus der Eingabe. Lücke: Platzhalter wie '-' oder 'keine' gelten als Kontakt (von den Kriterien nicht verlangt). Hinweis: Stammdaten werden über relativen Pfad gelesen, läuft nur aus dem Hauptverzeichnis.

## Offene Fragen an die Fachperson

- 
