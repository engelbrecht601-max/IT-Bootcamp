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

- **User Story:** Als Sachbearbeiter:in möchte ich, dass ein normaler Schaden mit bestehendem Vertrag und Schaden an einem Dritten als „gedeckt“ mit Selbstbehalt an die Schadenbewertung geht, damit er ohne Umweg weiterläuft.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Musterakte 1-2/standardfall: Vertrag GH-4711023 (läuft seit 01.03.2019 ohne Ende), Schadentag 01.11.2026, gemeldet am 03.11.2026, ein herabgefallener Dachziegel beschädigt das Auto des Nachbarn Jonas Albers. Wenn die Deckungsprüfung läuft, dann ist coverageDecision „gedeckt“, deductible 250 und reasoning eine kurze Begründung (nicht leer).
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3). Conformance 2 grün. Abgewandelte Akten per run(): anderer Vertrag/Selbstbehalt aus Stammdaten, Schadentag vor Vertragsbeginn -> nicht gedeckt, Gebäude als Schadenobjekt -> nicht gedeckt, unbekannter Vertrag -> nicht gedeckt; Begründung wird geprüft. Hinweis: alle Stammdaten-Selbstbehalte sind 250, daher nicht unterscheidbar; Hints/Spätmeldung gehören zu REQ-002.

### T2-REQ-002: Spätmeldung als „unter Vorbehalt“ melden

- **User Story:** Als Sachbearbeiter:in möchte ich, dass ein Schaden, der mehr als sechs Monate nach dem Schadentag gemeldet wird, nicht abgelehnt, sondern „unter Vorbehalt“ gedeckt wird, damit die Obliegenheitsverletzung festgehalten ist und die Bewertung den Hinweis zum Winterdienst bekommt.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Musterakte 1-2/grenzfall: Vertrag GH-4711587 (seit 15.01.2021 ohne Ende), Schadentag 19.12.2025, gemeldet am 04.11.2026, ein Paketzusteller bricht sich auf dem vereisten Gehweg das Handgelenk. Wenn die Deckungsprüfung läuft, dann ist coverageDecision „unter Vorbehalt”, deductible 250, und reasoning nennt die Spätmeldung (Obliegenheitsverletzung) in Kundensprache.
  2. Gegeben ein Schaden am 15.03.2026, wenn er am 15.09.2026 gemeldet wird, dann ist die Meldung rechtzeitig (coverageDecision „gedeckt”); wird er am 16.09.2026 gemeldet, dann ist sie verspätet (coverageDecision „unter Vorbehalt”). Die Frist zählt nach Kalendertagen.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T2-REQ-002: 4 Tests grün. Grenzfall-Akte: unter Vorbehalt, Selbstbehalt 250, Begründung nennt Spätmeldung/Obliegenheitsverletzung. Eigene Gegenprobe mit abgewandelten Daten unter vier Zeitzonen (UTC, Los Angeles, Auckland, Berlin), jeweils gleiches Ergebnis: 15.03.->15.09.2026 gedeckt, ->16.09. unter Vorbehalt, 31.08.->28.02. gedeckt, ->01.03. unter Vorbehalt; Meldung 22:30 UTC wird als Berliner Folgetag gezählt. Der frühere Zeitzonenfehler ist behoben. Winterdienst-Hinweis kommt aus der Beschreibung, Selbstbehalt aus den Stammdaten. pnpm conformance 2 grün. Lücke: alle vier Übungsverträge haben 250, daher ist der Selbstbehalt-Test nicht trennscharf.

### T2-REQ-003: Eigenschaden ablehnen

- **User Story:** Als Sachbearbeiter:in möchte ich, dass ein Eigenschaden als „nicht gedeckt“ mit verständlicher Begründung an die Schadenbewertung geht, damit der Kunde weiß, dass die Wohngebäudeversicherung zuständig ist.
- **Akzeptanzkriterien:**
  1. Gegeben ist die Musterakte 1-2/ablehnungskandidat: Vertrag GH-4712390, Schadentag 28.10.2026, Rohrbruch setzt die vom Eigentümer selbst genutzte Einliegerwohnung unter Wasser, Anspruch stellt die Hausverwaltung des Versicherungsnehmers (Hausverwaltung Kramer & Söhne GbR). Wenn die Deckungsprüfung läuft, dann ist coverageDecision „nicht gedeckt“, deductible 250, und reasoning erklärt in Kundensprache, dass es ein Schaden am eigenen Gebäude ist und die Wohngebäudeversicherung zuständig ist.
  2. Gegeben dieselbe Akte, bei der im Hergang „vermietet“ statt „selbst genutzt“ steht und ein Mieter den Anspruch stellt, wenn die Deckungsprüfung läuft, dann ist es ein Drittschaden und coverageDecision „gedeckt“.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage2/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T2-REQ-003: 3 Tests gruen. pnpm conformance 2 gruen. Gegenprobe mit abgewandelter Akte: Original nicht gedeckt/250 mit Begruendung Eigengebaeude und Wohngebaeudeversicherung; 'vermietet' + Mieter -> gedeckt; anderer Vertrag -> Selbstbehalt aus Stammdaten. Keine festen Werte, Entscheidung kommt aus Beschreibung. Luecken: Eigenschaden wird nur am Hergangstext erkannt (selbst genutzt/selbst bewohnt), nicht am Anspruchsteller; Schreibweise 'selbstgenutzt' oder Hausverwaltung ohne Hinweis ergibt gedeckt; Mieter + 'selbst genutzt' ergibt nicht gedeckt. Von den Kriterien nicht verlangt.

> **Auslegungsentscheidungen (nach Aussagen der Fachperson):**
> - Drittschaden: Ob Mensch oder Sache betroffen ist, spielt keine Rolle; entscheidend ist, dass der Geschädigte ein Dritter ist und nicht der Eigentümer oder sein eigener Bereich. Ein Paketzusteller ist ein Dritter.
> - Eigenschaden: erkennbar am Anspruchsteller (Versicherungsnehmer selbst oder seine Hausverwaltung) und an Hinweisen wie „selbst genutzt“ oder „selbst bewohnt“ im Hergang. Steht „vermietet“ dabei, ist der Mieter ein Dritter.
> - Frist: sechs Monate, gerechnet in Kalendertagen; verspätet ist kein Ablehnungsgrund, sondern „unter Vorbehalt“.
> - Selbstbehalt: 250 € je Schadenfall, wird immer mitgegeben.

## Offene Fragen an die Fachperson

- 
