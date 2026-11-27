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

### T1-REQ-001: Schadenmeldung mit Pflichtangaben aufnehmen und optional erweitern

- **User Story:** Als Sachbearbeiter:in möchte ich die Pflichtangaben einer Schadenmeldung erfassen und optional weitere Informationen hinzufügen, damit ich den Vorgang mit vollständiger oder erweiterter Information anlegen kann.
- **Akzeptanzkriterien:**
  1. Gegeben: Die Meldung SCH-2026-00101 (Standardfall) mit Versicherungsscheinnummer „gh 4711023“, Schadentag „1.11.2026“, Hergang, Anspruchsteller „Jonas Albers“ und beschädigtem Objekt „Auto, Baujahr 2021“. Wenn: Die Aufnahme läuft. Dann: Der Vorgang wird angelegt, `stage1.isComplete` ist `true`, `stage1.damageType` ist „Sachschaden“, `stage1.policyNumber` ist „GH-4711023“, `stage1.incidentDate` ist „2026-11-01“, es gibt keinen `error`-Block, genau ein Trace-Eintrag mit `stage: 1` und `action: "erfasst"` kommt dazu, und `meta.currentStage` ist 2.
  2. Gegeben: Die Schadensart nennt der Melder selbst: entweder ausdrücklich (`damageType`: „Personenschaden“, „Sachschaden“ oder „Vermögensschaden“) oder durch die Angabe einer Verletzung (z. B. „Handgelenk gebrochen“ in SCH-2026-00102, Grenzfall) bzw. eines beschädigten Objekts (z. B. „Auto, Baujahr 2021“). Wenn: Die Aufnahme läuft. Dann: SCH-2026-00102 wird als „Personenschaden“ angelegt, SCH-2026-00101 als „Sachschaden“. Sind eine Verletzung und ein beschädigtes Objekt angegeben, gilt „Personenschaden“ (hat Vorrang), auch wenn der Melder „Sachschaden“ nennt.
  3. Gegeben: Eine Meldung ohne Schadensart, also ohne `damageType`, ohne Verletzung und ohne beschädigtes Objekt (z. B. SCH-2026-00101 ohne die Angabe „Auto, Baujahr 2021“). Wenn: Die Aufnahme läuft. Dann: Der Vorgang wird nicht angelegt und nicht als Sachschaden angenommen. Die Akte hat einen `error`-Block mit `stage: 1` und `code: "UNVOLLSTAENDIGE_MELDUNG"`, die Meldung nennt die fehlende Angabe („Schadensart“), genau ein Trace-Eintrag mit `action: "abgebrochen"` kommt dazu, es gibt keinen `stage1`-Block, und `meta.currentStage` bleibt 1.
  4. Gegeben: Eine Meldung, bei der eine der übrigen Pflichtangaben fehlt: Versicherungsscheinnummer, Schadentag, Hergang oder Name des Anspruchstellers (z. B. SCH-2026-00101 ohne `claimantName`). Wenn: Die Aufnahme läuft. Dann: Wie in Kriterium 3: Abbruch mit `error.code` „UNVOLLSTAENDIGE_MELDUNG“, `error.message` nennt die fehlende Angabe, Trace „abgebrochen“, kein `stage1`-Block.
  5. Gegeben: Eine Pflichtangabe ist ein leerer String, besteht nur aus Leerzeichen, ist `null` oder fehlt ganz. Wenn: Die Aufnahme läuft. Dann: Sie gilt als fehlend, Ergebnis wie in Kriterium 4.
  6. Gegeben: Ein eindeutig lesbarer Schadentag in einer der Schreibweisen „1.11.2026“, „01.11.26“ oder „2026-11-01“. Wenn: Die Aufnahme läuft. Dann: Alle drei werden akzeptiert und als „2026-11-01“ in `stage1.incidentDate` gespeichert.
  7. Gegeben: Ein Schadentag, den die Fachperson nicht sicher lesen kann (z. B. „gestern“ oder „31.02.2026“). Wenn: Die Aufnahme läuft. Dann: Der Schadentag gilt als fehlend. Es gibt keinen Absturz, sondern Abbruch wie in Kriterium 4 (`UNVOLLSTAENDIGE_MELDUNG`, Meldung nennt den Schadentag, Trace „abgebrochen“, kein `stage1`-Block).
  8. Gegeben: Ein lesbarer Schadentag, der nach dem Tag der Meldung liegt (z. B. „4.11.2026“ bei `report.receivedAt` 2026-11-03T08:12:00Z). Wenn: Die Aufnahme läuft. Dann: Der Vorgang wird nicht angelegt, aber nicht als unvollständig behandelt: `error.code` ist „UNGUELTIGER_SCHADENTAG“, Trace „abgebrochen“, kein `stage1`-Block, `meta.currentStage` bleibt 1.
  9. Gegeben: Eine vollständige Meldung mit zusätzlich Forderung „2.340 €“, Kostenvoranschlag „2.340,00 € (Kostenvoranschlag Autohaus Brandt)“, Telefonnummer oder E-Mail und beschädigtem Objekt „Auto, Baujahr 2021“ (SCH-2026-00101). Wenn: Die Aufnahme läuft. Dann: Der Vorgang wird angelegt und alle optionalen Angaben werden erfasst: `claimedAmount` 2340, `costEstimate` 2340, `claimant.contact`, `damagedItem.kind` „Fahrzeug“.
  10. Gegeben: Eine vollständige Meldung ohne optionale Angaben (SCH-2026-00102, Grenzfall: ohne Forderung und ohne Kostenvoranschlag). Wenn: Die Aufnahme läuft. Dann: Der Vorgang wird trotzdem angelegt, `stage1.isComplete` ist `true`, und `claimedAmount` sowie `costEstimate` fehlen im Block.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-001: 18 Tests grün. pnpm conformance 1: alle drei Musterakten ok. Mit abgeänderter Standardakte (anderer Name, Scheinnummer, Datum 2.10.26, Beträge, Objekt Küche; Vermögensschaden; Schadentag = Meldetag vs. +1; null/Leerzeichen; Verletzung plus Sachschaden) ändern sich die Ergebnisse jeweils richtig, keine festen Werte. Lücken: einzelne Tests prüfen Trace/isComplete nicht (Kriterium 4c, 5, 10), Verhalten aber von mir bestätigt; Objektalter rechnet mit heutigem Datum (nicht gefordert).

> Auslegungsentscheidungen:
> - Schadensart: Der Melder muss sie angeben (Interview 2026-11-27); entscheidend ist, was tatsächlich passiert ist. Verletzte Person → Personenschaden (Vorrang vor Sachschaden), sonst Sachschaden; Vermögensschaden nur, wenn weder Mensch noch Sache betroffen sind.
> - Die Musterakten enthalten kein Feld `damageType`. Wir lesen die Schadensart deshalb auch aus den Angaben des Melders: Verletzung angegeben → Personenschaden, beschädigtes Objekt angegeben → Sachschaden. Ohne beides und ohne ausdrückliche Angabe fehlt die Schadensart. Der Fall „Angabe und Hergang passen nicht zusammen“ ist der Fachperson noch nicht vorgespielt worden (siehe offene Fragen).
> - Verletzung bzw. beschädigtes Objekt sind laut Fachperson optionale Angaben („ohne sie lege ich den Vorgang trotzdem an“). Sie bestimmen aber die Schadensart, wenn der Melder diese nicht ausdrücklich nennt.
> - Fehlende Pflichtangabe oder nicht sicher lesbarer Schadentag („gestern“): Vorgang nicht anlegen, Abbruch mit `error.code` „UNVOLLSTAENDIGE_MELDUNG“, Trace „abgebrochen“, kein `stage1`-Block. Das Nachfragen beim Melder liegt außerhalb dieser Stage. Der Block `stage1` mit `isComplete: false` kommt daher nie vor.
> - Lesbares Datum nach dem Meldetag oder in der Zukunft: „UNGUELTIGER_SCHADENTAG“. Lesbar sind „1.11.2026“, „01.11.26“ und „2026-11-01“; zweistellige Jahre lesen wir als 20xx. Ein Tag, den es im Kalender nicht gibt („31.02.2026“), gilt als nicht lesbar.
> - Versicherungsscheinnummer: Normalisierung mit Bindestrichen und Großbuchstaben (z. B. "gh 4711023" → "GH-4711023")
> - Schadendatum: Umwandlung von deutschem Format zu ISO-Format (z. B. "1.11.2026" → "2026-11-01")
> - Beträge: Parsing von deutschen Formaten mit Punkt-Tausender-Trennzeichen (z. B. "2.340 €" → 2340.0)
> - Beschädigtes Objekt: Automatische Kategorisierung nach Schlüsselwörtern in der Beschreibung (Auto → Fahrzeug, Haus → Gebäude, Küche → Möbel)
> - Alter berechnet: Differenz zwischen aktuelles Jahr und Baujahr aus der Beschreibung

### T1-REQ-002: Verspätete Meldung markieren

- **User Story:** Als Sachbearbeiter:in möchte ich, dass verspätete Meldungen markiert werden, damit der Kollege in der Deckungsprüfung sofort sieht, ob eine Meldung die Sechs-Monats-Frist überschritten hat.
- **Akzeptanzkriterien:**
  1. Gegeben: Ein Schadentag am 31.08.2026 und eine Meldung am 28.02.2027 deutsche Zeit. Wenn: Die Aufnahme läuft. Dann: `stage1.isOverdue` ist `false` (die Meldung ist pünktlich).
  2. Gegeben: Ein Schadentag am 31.08.2026 und eine Meldung am 01.03.2027 deutsche Zeit. Wenn: Die Aufnahme läuft. Dann: `stage1.isOverdue` ist `true` (die Meldung ist verspätet).
  3. Gegeben: Ein Schadentag am 31.08.2026 und eine Meldung um 00:30 UTC am 01.03.2027 (das ist 01:30 Uhr MEZ am 01.03.2027 deutsche Zeit). Wenn: Die Aufnahme läuft. Dann: `stage1.isOverdue` ist `true`. Die Frist wird nach deutscher Zeit berechnet, nicht nach UTC.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T1-REQ-002: 7 Tests grün, decken alle drei Kriterien ab (Fristtag 28.02.2027 pünktlich, 01.03. verspätet, 00:30 UTC = deutsche Zeit). pnpm conformance 1: alle 3 Musterakten grün (früherer Befund zum fehlenden Feld ist behoben). Abgewandelte Eingaben (Schadentag 31.12.2026, 30.08.2025, 15.01.2026, jeweils eine Sekunde vor/nach Fristende in deutscher Zeit) liefern das richtige Ergebnis; nichts fest eingetragen.

> Auslegungsentscheidung:
> - Sechs-Monats-Frist: Genau sechs Monate nach dem Schadentag. Wenn der Schadentag der 31. eines Monats ist und es sechs Monate später keinen 31. gibt, gilt der Monatsletzte (z.B. 31.08. → 28.02.). Die Berechnung erfolgt immer nach deutscher Zeit (Europe/Berlin), nicht nach UTC. Ist die Meldung älter als diese Frist, wird `isOverdue` auf `true` gesetzt.

### T1-REQ-003: Möglicher Eigenschaden markieren

- **User Story:** Als Sachbearbeiter:in möchte ich erkennen, wenn die Meldung von der Hausverwaltung kommt statt vom Versicherungsnehmer selbst, damit der Kollege in der Deckungsprüfung sofort sieht, dass es ein Eigenschaden-Risiko gibt.
- **Akzeptanzkriterien:**
  1. Gegeben: Die Meldung SCH-2026-00103 mit Versicherungsscheinnummer „GH-4712390" (Versicherungsnehmer: Heinrich Kramer, Hausverwaltung: Hausverwaltung Kramer & Söhne GbR), Anspruchsteller „Hausverwaltung Kramer & Söhne GbR". Wenn: Die Aufnahme läuft. Dann: Im Trace-Eintrag steht eine Note „Möglicher Eigenschaden: Die Hausverwaltung des Versicherungsnehmers meldet."
  2. Gegeben: Die Meldung SCH-2026-00101 mit Versicherungsscheinnummer „GH-4711023" (Versicherungsnehmer: Marta Albrecht, keine Hausverwaltung eingetragen), Anspruchsteller „Marta Albrecht". Wenn: Die Aufnahme läuft. Dann: Im Trace-Eintrag steht keine solche Note.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (3 von 3), Konformität Stufe 1 grün. Gegenprobe mit abgewandelten Eingaben: Note kommt nur, wenn der Melder die im Vertragsbestand eingetragene Hausverwaltung ist (auch bei anderer Hausverwaltung GH-4711587); Versicherungsnehmer selbst, Hausverwaltung unter fremdem Vertrag oder Vertrag ohne Hausverwaltung ergeben keine Note. Lücke (nicht im Kriterium): Name wird exakt verglichen, ein Leerzeichen am Ende oder andere Groß-/Kleinschreibung löst die Note nicht aus.

### T1-REQ-004: Rückweg zum Anspruchsteller erfassen

- **User Story:** Als Sachbearbeiter:in möchte ich eine Telefonnummer oder E-Mail-Adresse des Anspruchstellers erfassen, damit der Kollege in der nächsten Stelle nachfragen kann.
- **Akzeptanzkriterien:**
  1. Gegeben: Eine Meldung mit Telefonnummer. Wenn: Die Aufnahme läuft. Dann: Die Telefonnummer wird in `stage1.claimant.contact` erfasst.
  2. Gegeben: Eine Meldung mit E-Mail-Adresse. Wenn: Die Aufnahme läuft. Dann: Die E-Mail wird in `stage1.claimant.contact` erfasst.
  3. Gegeben: Eine Meldung ohne Telefonnummer und ohne E-Mail. Wenn: Die Aufnahme läuft. Dann: Der Vorgang wird trotzdem angelegt und es gibt einen Vermerk „Rückruf nicht möglich" im Trace-Eintrag.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/stage1/src/index.ts
- **Verifiziert:** 2026-11-27, Tests grün (4 von 4), Konformität Stufe 1 grün. Gegenprobe mit abgewandelten Eingaben: Telefonnummer und E-Mail werden unverändert übernommen, ohne Angabe oder mit leerem Text fehlt das Kontaktfeld und der Vermerk Rückruf nicht möglich steht im einen Trace-Eintrag; mit Kontakt kein Vermerk. Lücke (nicht im Kriterium): Besteht die Angabe nur aus Leerzeichen, kommt zwar der Vermerk, aber die Leerzeichen werden trotzdem als Kontakt gespeichert, entgegen der eigenen Auslegungsentscheidung.

> Auslegungsentscheidung:
> - Rückweg erfassen: Wenn vorhanden, wird die Telefonnummer oder E-Mail-Adresse aus `report.answers.claimantContact` unverändert in `stage1.claimant.contact` übernommen. Wenn `claimantContact` fehlt, leer ist oder nur Leerzeichen enthält, wird das Feld `contact` nicht in `stage1.claimant` aufgenommen und es erscheint der Vermerk „Rückruf nicht möglich" im Trace-Eintrag. Wenn zusätzlich ein möglicher Eigenschaden vorliegt, werden beide Vermerke kombiniert.

## Offene Fragen an die Fachperson

- Wie geht die Schadenaufnahme damit um, wenn die Angabe des Melders und der Hergang nicht zusammenpassen? (Die Fachperson hat darum gebeten, einen Fall durchzuspielen.)
