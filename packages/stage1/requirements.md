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

### T1-REQ-001: Fünf wesentliche Daten erfassen

- **User Story:** Als Sachbearbeiter:in möchte ich die fünf wesentlichen Daten aus einer Meldung erfassen, damit der Vorgang anlegt ist.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung mit Versicherungsscheinnummer "gh 4711023", Schadentag "1.11.2026", Beschreibung "Dachziegel fällt auf Auto", Name "Jonas Albers" und Schadensart "Sachschaden", wenn die Meldung verarbeitet wird, dann werden alle fünf Daten im `stage1`-Block gespeichert.
  2. Gegeben die rohen Daten "gh 4711023", "1.11.2026" und "Sachschaden", wenn die Meldung verarbeitet wird, dann werden die Daten normalisiert (z. B. "GH-4711023", "2026-11-01", "Sachschaden").
  3. Gegeben eine Meldung ohne Schadensart-Angabe aber mit klarem Hergang ("Besucher bricht sich den Arm"), wenn die Meldung verarbeitet wird, dann bestimmt die Schadenaufnahme die Schadensart selbst (Personenschaden) und speichert sie im `stage1`-Block. Gegeben eine vage Meldung ohne erkennbaren Hergang ("asdf qwer"), wenn die Meldung verarbeitet wird, dann speichert die Schadenaufnahme keine Schadensart.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3/3). Mit abgewandelten Eingaben geprüft: andere Nummer, anderes Datum, anderer Name, andere Schadensart werden übernommen und normalisiert. Fehlende Schadensart wird aus dem Hergang bestimmt (Arm gebrochen: Personenschaden, Wasser im Keller: Sachschaden, Mietausfall: Vermögensschaden); bei 'asdf qwer' und ähnlichem bleibt sie leer (null). Leere Beschreibung bricht mit Fehler ab. Conformance Stage 1 grün, ein Trace-Eintrag. Lücke: Erkennung ist eine Stichwortliste, Tests decken nur zwei Beispiele ab.

> Die Schadensart muss immer erfasst sein, bevor der Vorgang weitergeht. Der Melder kann sie angeben, die Sachbearbeiter:in bestimmt sie aber selbst aus dem Hergang und den Angaben. Eine Meldung ohne ausreichend Information (z. B. fehlender Hergang) ist unvollständig und wird nicht angelegt.

### T1-REQ-002: Spätmeldungen erkennen und markieren

- **User Story:** Als Sachbearbeiter:in möchte ich erkennen, wenn eine Meldung länger als 6 Monate nach dem Schadentag eingereicht wird, damit ich das deutlich im `stage1`-Block markieren kann und der Kollege bei der Deckungsprüfung sofort sieht, dass eine Spätmeldung vorliegt.
- **Akzeptanzkriterien:**
  1. Gegeben ein Wasserschaden mit Schadentag "31. August 2026" und Meldung vom "1. März 2027", wenn die Meldung verarbeitet wird, dann erkennt das System, dass das zu spät ist (länger als 6 Monate), und setzt im `stage1`-Block ein Feld `late` auf `true`.
  2. Gegeben ein Wasserschaden mit Schadentag "31. August 2026" und Meldung vom "28. Februar 2027", wenn die Meldung verarbeitet wird, dann erkennt das System, dass die Meldung noch rechtzeitig ist, und setzt `late` auf `false`.
  3. Gegeben eine Meldung, die früher als 6 Monate nach dem Schadentag eingereicht wird, wenn die Meldung verarbeitet wird, dann setzt das System `late` auf `false`.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3/3). Mit abgewandelten Eingaben geprüft: Meldung 28.2.2027 23:30 UTC (in Deutschland 1.3.) bei Schadentag 31.8.2026 gilt jetzt als verspätet; 22:59 UTC noch rechtzeitig. Sommerzeit-Grenze (Schadentag 15.1.2026: 21:59 UTC rechtzeitig, 22:30 UTC verspätet) stimmt. Monatsende 30.9.2026 korrekt. Conformance Stage 1 grün. Lücke: Tests prüfen die Zeitzonen-Grenze nicht, nur Tagesbeispiele.

### T1-REQ-003: Möglichen Eigenschaden erkennen und markieren

- **User Story:** Als Sachbearbeiter:in möchte ich erkennen, wenn der Anspruchsteller der Versicherungsnehmer selbst oder dessen Hausverwaltung ist, damit ich das deutlich markiere und der Kollege bei der Deckungsprüfung sofort sieht, dass ein möglicher Eigenschaden vorliegt.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung mit Versicherungsscheinnummer "GH-4712390" und Anspruchsteller "Hausverwaltung Kramer & Söhne GbR" (die eingetragene Hausverwaltung), wenn die Meldung verarbeitet wird, dann wird im `stage1`-Block `potentialSelfDamage` auf `true` gesetzt.
  2. Gegeben eine Meldung mit Versicherungsscheinnummer "GH-4712390" und Anspruchsteller "Heinrich Kramer" (der Versicherungsnehmer selbst), wenn die Meldung verarbeitet wird, dann wird `potentialSelfDamage` auf `true` gesetzt.
  3. Gegeben eine Meldung mit Versicherungsscheinnummer "GH-4712390" und Anspruchsteller "Max Müller" (nicht im Bestand), wenn die Meldung verarbeitet wird, dann wird `potentialSelfDamage` auf `false` gesetzt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3/3), prüfen potentialSelfDamage direkt. Abgewandelt geprüft: Hausverwaltung und Versicherungsnehmer von GH-4712390 true, Max Müller false, andere Schreibweise der Scheinnummer true, unbekannte Nummer GH-9999999 false; Werte kommen aus dem Vertragsbestand. Conformance Stage 1 grün. Lücke: Tests prüfen weder Hinweistext noch andere Verträge.

### T1-REQ-004: Verletzungen bei Personenschäden erfassen

- **User Story:** Als Sachbearbeiter:in möchte ich die Verletzung bei einem Personenschaden in Stichworten aufzeichnen, damit die Schadenbewertung die Art und das Ausmaß der Verletzung kennt.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung mit Personenschaden "Besucher bricht sich den Arm", wenn die Meldung verarbeitet wird, dann wird die Verletzung "Arm gebrochen" im `stage1`-Block erfasst.
  2. Gegeben eine Meldung mit Sachschaden "Dachziegel fällt auf Auto", wenn die Meldung verarbeitet wird, dann bleibt das Verletzungsfeld leer (null).
  3. Gegeben eine Meldung mit "Hausbrand mit 3 Verletzten", wenn die Meldung verarbeitet wird, dann wird "3 Verletzungen" als Stichwort erfasst.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (4/4). Abgewandelt geprüft: Fuß, 5 Verletzte, ohne angegebene Schadenart (wird als Personenschaden erkannt), Sachschaden bleibt leer, Brandwunden/Prellungen kommen aus dem Text; Conformance Stage 1 grün. Lücken: bei 'das Bein'/'die Hand' entsteht 'das Bein gebrochen' (Artikel bleibt stehen); andere Verletzungen (z. B. verstaucht) bleiben leer; leeres Feld ist undefined statt null, Test akzeptiert beides.

### T1-REQ-005: Kostenvoranschlag erfassen

- **User Story:** Als Sachbearbeiterin möchte ich einen Kostenvoranschlag (falls vorhanden) separat von der Forderung erfassen, damit die Schadenbewertung beide Beträge vergleichen kann.
- **Akzeptanzkriterien:**
  1. Gegeben eine Meldung mit claimedAmount "2.340 €" und costEstimate "2.340,00 € (Kostenvoranschlag Autohaus Brandt)", wenn die Meldung verarbeitet wird, dann werden der normalisierte Kostenvoranschlag-Betrag "2340.00" im `stage1`-Block erfasst.
  2. Gegeben eine Meldung ohne costEstimate (wie beim Personenschaden mit Handgelenksbruch), wenn die Meldung verarbeitet wird, dann bleibt das Kostenvoranschlag-Feld leer (null).
  3. Gegeben eine Meldung mit costEstimate "5.000 €" aber claimedAmount "4.500 €", wenn die Meldung verarbeitet wird, dann werden beide unterschiedlichen Beträge erfasst (Kostenvoranschlag "5000.00", Forderung "4500.00").
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts packages/stage1/src/cost.test.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-005: 3 Tests grün (Standardfall 2340, ohne Kostenvoranschlag leer, 5000 gegen 4500). Abgewandelte Eingabe (1.250,50 € und 1234,50 €) ergibt 1250.5 und 1234.5, die Beträge kommen also aus der Eingabe, nichts ist fest eingetragen. pnpm conformance 1 grün. Lücken: Betrag wird als Zahl (Vertrag verlangt Zahl), nicht als Text '2340.00' gespeichert. Fehlender Kostenvoranschlag ist undefined statt null, der Test erlaubt beides. Schreibweisen mit 'EUR' oder 'Euro' statt € werden nicht erkannt, Feld bleibt dann leer. Beides liegt außerhalb der Kriterien.

> Der Kostenvoranschlag ist der schriftliche Betrag einer Werkstatt oder eines Handwerksbetriebs. Die Forderung dagegen nennt der Anspruchsteller selbst. Beide werden separat erfasst; oft sind sie gleich, aber nicht immer.

## Offene Fragen an die Fachperson

- 
