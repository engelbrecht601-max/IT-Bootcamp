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

### T3-REQ-001: Sachschaden bewerten – Kostenvoranschlag minus Selbstbehalt

- **User Story:** Als Sachbearbeiter:in möchte ich den Sachschaden berechnen, damit die Leistung korrekt reguliert wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Sachschaden mit Kostenvoranschlag 2.340 €, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 2.090 € und die Berechnung ist dokumentiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (6/6). Mit abgewandelten Werten (Kostenvoranschlag 1.234,5 und Selbstbehalt 100 sowie 5.000 und 500) ändern sich Schadenhöhe, Berechnung und Trace korrekt, nichts ist fest eingetragen. Conformance Stage 3 grün, ein Trace-Eintrag, nur Block stage3. Lücken, die spätere Anforderungen regeln: nicht gedeckte Akte wird noch bewertet, Grenzfall ohne Kostenvoranschlag bricht ab.

### T3-REQ-002: Personenschaden unter Vorbehalt – vorläufig bewerten

- **User Story:** Als Sachbearbeiter:in möchte ich Schäden unter Vorbehalt vorläufig bewerten, damit ich Rechtsstreitigkeiten vermeiden kann und die Option behalte, den Betrag später zurückzufordern.
- **Akzeptanzkriterien:**
  1. Gegeben ein Personenschaden mit gebrochenen Handgelenk, Deckung „unter Vorbehalt" und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 2.750 € (3.000 € − 250 €) und die Bewertung ist als vorläufig markiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-002 grün (5 Tests); pnpm conformance 3 grün. Gegenprobe mit abgewandelter Grenzfall-Akte: Selbstbehalt 300 gibt 2.700, Prellung gibt 250 (500-250), Deckung gedeckt oder unbekannte Verletzung gibt Fehler, ohne Selbstbehalt 3.000; Betrag und Rechenweg folgen der Eingabe. Lücken: Tabelle enthält den Eintrag 'Schädigung durch Sturz' mit 3.000 €, der im Interview nicht genannt wurde (sollte laut Fachperson 'nicht in Tabelle' sein, spätere Anforderung). Der Test mit anderer Verletzung prüft den Betrag nicht, nur dass einer da ist und vorläufig gesetzt ist.

### T3-REQ-003: Nichtdeckung – keine Bewertung

- **User Story:** Als Sachbearbeiter:in möchte ich Fälle ohne Deckung nicht bewerten, damit nicht unnötig Zeit verschwendet wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Sachschaden mit Kostenvoranschlag 8.900 €, Deckung „nicht gedeckt", wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 0 € und die Berechnung ist „Keine Bewertung mangels Deckung.".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-003 gruen (5 Tests), pnpm conformance 3 gruen. Gegenprobe mit Musterakte Ablehnungskandidat: Entscheidung 'nicht gedeckt' gibt 0 EUR und 'Keine Bewertung mangels Deckung.' auch bei anderem oder fehlendem Kostenvoranschlag; mit 'gedeckt' wird normal bewertet (8.650). Ein Trace-Eintrag, naechste Stage gesetzt. Luecke: Der Text der Berechnung ist erwartungsgemaess fest, der Test prueft Betrag und Text exakt.

### T3-REQ-004: Verdienstausfall bei Personenschaden – mit Nachweis

- **User Story:** Als Sachbearbeiter:in möchte ich Verdienstausfälle bei Personenschaden berücksichtigen, damit die Schadenhöhe vollständig berechnet wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Personenschaden mit gebrochenen Handgelenk, Verdienstausfall mit Nachweis 500 €, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 3.250 € (3.000 € + 500 € − 250 €) und die Berechnung ist dokumentiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-004 gruen (5 Tests), pnpm conformance 3 gruen. Gegenprobe mit abgewandelten Akten: Verdienstausfall 800 -> 3.550; ohne Nachweis oder ohne Verdienstausfall -> 2.750; Selbstbehalt 100 -> 3.400; Prellung -> 750; unbekannte Verletzung -> Fehler. Betraege kommen aus der Akte, Berechnung wird mitgeschrieben. Luecke: Der fuenfte Test (Prellung, Titel nennt 650) prueft den Betrag nicht, nur dass einer vorhanden ist; das Kriterium selbst ist durch Test 1 und 2 exakt abgedeckt. Die Verletzungstabelle (3.000 EUR Handgelenk) ist fest im Code, gehoert aber zu T3-REQ-002.

### T3-REQ-005: Verletzungstabelle aufräumen

- **User Story:** Als Sachbearbeiter:in möchte ich, dass nur im Interview besprochene Verletzungen bewertet werden, damit keine erfundenen Einträge zu falschen Bewertungen führen.
- **Akzeptanzkriterien:**
  1. Gegeben ein Personenschaden mit gebrochenen Handgelenk, Selbstbehalt 250 € und Deckung gedeckt, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 2.750 € (3.000 € − 250 €).
  2. Gegeben ein Personenschaden mit Verletzung »Sturz«, wenn die Bewertung durchgeführt wird, dann bricht sie ab mit Fehler.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-005 gruen (5 Tests), pnpm conformance 3 gruen. Gegenprobe mit abgewandelten Akten: Handgelenk gebrochen mit Selbstbehalt 250 -> 2.750, mit 100 -> 2.900 (Rechenweg folgt der Akte); Sturz (gedeckt und unter Vorbehalt) und Beinbruch -> Fehler mit Abbruch-Eintrag; Arm gebrochen 3.000 und Prellung 500 wie im Interview. Der Eintrag Schaedigung durch Sturz ist aus der Tabelle entfernt. Luecke: Die Tests pruefen nur Handgelenk und Sturz, nicht die uebrigen Tabelleneintraege; die Tabelle selbst ist laut Interview fest vorgegeben.

### T3-REQ-006: Beweissicherung und Dokumentation

- **User Story:** Als Sachbearbeiter:in möchte ich die von der Aufnahme eingereichten Beweise und Unterlagen dokumentieren, damit ich nachvollziehen kann, welche Unterlagen der Bewertung zugrunde liegen.
- **Akzeptanzkriterien:**
  1. Gegeben ein Sachschaden mit Kostenvoranschlag 2.340 €, eingereichte Unterlagen (Kaufbeleg, Fotos), Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann enthält die Akte eine Liste der eingereichten Unterlagen (Kaufbeleg, Fotos) und die Schadenhöhe ist 2.090 €.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3 Stück, davon einer mit abgewandelten Werten); Abwandlung von Hand (900 €, Selbstbehalt 150 €, andere Unterlagen) ergibt 750 € und die geänderte Liste; ohne Unterlagen kein Eintrag; Konformität Stage 3 grün. Keine festen Werte gefunden.

### T3-REQ-007: Sachschaden über 5.000 € – vorläufig bewerten

- **User Story:** Als Sachbearbeiter:in möchte ich Sachschäden über 5.000 € als vorläufig markieren, damit ein echtes Gutachten später hinzugezogen wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Sachschaden mit Kostenvoranschlag 5.500 €, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 5.250 € (5.500 € − 250 €) und die Bewertung ist als vorläufig markiert.
  2. Gegeben ein Sachschaden mit Kostenvoranschlag 5.000 €, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 4.750 € (5.000 € − 250 €) und die Bewertung ist nicht als vorläufig markiert.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, Tests (6) grün. Abgewandelte Eingaben (5.500/250, 5.000/250, 5.000,01/0, 7.800/300, 12.000/1.000, 4.999/100) liefern richtige Schadenhöhe und vorläufig-Kennzeichen nur über 5.000 €; Werte kommen aus der Akte. Conformance Stage 3 grün, ein Trace-Eintrag. Hinweis: Sachschaden unter Vorbehalt unter 5.000 € ist nicht Teil dieser Anforderung.

> Die Markierung „vorläufig" bedeutet, dass ein unabhängiger Gutachter den Schaden noch prüfen muss, bevor die Leistung ausbezahlt wird.

### T3-REQ-008: Gutachterbericht erfassen und bewerten

- **User Story:** Als Sachbearbeiter:in möchte ich Gutachterberichte zu großen Schäden erfassen und die Bewertung auf Basis der Gutachterfeststellungen durchführen, damit die Leistung auf Grundlage einer unabhängigen Prüfung reguliert wird.
- **Akzeptanzkriterien:**
  1. Gegeben ein Sachschaden mit Kostenvoranschlag 5.500 €, ein Gutachterbericht zeigt Reparaturkosten von 5.200 €, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 4.950 € (5.200 € − 250 €) und die Quelle ist „Gutachterbericht" dokumentiert.
  2. Gegeben ein Sachschaden mit Gutachterbericht, der einen Totalschaden mit Zeitwert 18.000 € feststellt, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 17.750 € (18.000 € − 250 €) und ist dokumentiert als „Totalschaden".
  3. Gegeben ein Sachschaden mit Gutachterbericht zeigt Reparaturkosten von 7.000 € und Wertminderung 500 €, Deckung gedeckt und Selbstbehalt 250 €, wenn die Bewertung durchgeführt wird, dann ist die Schadenhöhe 7.250 € (7.000 € + 500 € − 250 €) und ist dokumentiert als „mit Wertminderung".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage3/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T3-REQ-008: 10 Tests gruen, Dokumentationstests pruefen jetzt exakt die Begriffe Gutachterbericht, Totalschaden, mit Wertminderung. Gegenprobe mit abgewandelten Werten (9.100/400, Totalschaden 12.000/100, 2.000+50/10): Betraege und Dokumentation passen. pnpm conformance 3 gruen. Hinweis: Totalschaden-Zeitwert wird im Feld repairCosts erwartet.

> Auslegungsentscheidungen: Wenn ein Gutachterbericht vorliegt, ersetzt er den Kostenvoranschlag. Die Dokumentation der Bewertung nennt die Kategorie (Gutachterbericht, Totalschaden oder mit Wertminderung) als Rückverfolgung zur Quelle. Die Bewertung wird nicht als vorläufig gekennzeichnet, da der Gutachter bereits die unabhängige Prüfung durchgeführt hat.

## Offene Fragen an die Fachperson

- 
