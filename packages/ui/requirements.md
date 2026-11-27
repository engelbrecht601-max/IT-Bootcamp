# Anforderungen Task 5: Oberfläche

Zeigt Sachbearbeitenden den Vorgang über alle vier Stages hinweg.

Diese Datei ist Auftrag, Testvorlage und Nachweis zugleich. `pnpm check` prüft ihr Format.

## Regeln

- Jede Anforderung hat eine ID `T5-REQ-NNN`, fortlaufend ab `T5-REQ-001`. Eine ID wird nie neu vergeben, auch nicht nach dem Streichen.
- Akzeptanzkriterien stehen als Gegeben/Wenn/Dann da, so konkret, dass ein Test sie wörtlich prüfen kann.
- Die ID steht im Code-Kommentar an der Stelle, die die Anforderung umsetzt, und im Namen des Tests, der sie prüft: `test("[T5-REQ-001] …")`.
- Ab Status `umgesetzt` braucht jede Anforderung mindestens einen Test mit ihrer ID, sonst schlägt `pnpm check` fehl.
- Status und `Verifiziert` setzt nur `pnpm req`, niemand von Hand. Geprüft wird von einem unabhängigen Prüfer (Subagent `verifier`), den ihr aus eurer eigenen Sitzung startet.
- Es ist immer nur eine Anforderung in Arbeit. Weitere Ideen stehen in `ideen.md`.
- Auslegungsentscheidungen, die beim Bauen fallen, kommen als Zitatblock direkt unter die Anforderung.
- Fehlt ein Feld im Contract, legt Claude es mit `pnpm contracts:add` an und nennt dabei eine ID aus dieser Datei.

Status: `offen` → `spezifiziert` → `umgesetzt` → `verifiziert`, oder `gestrichen`.

## Vorlage

```markdown
### T5-REQ-001: Kurzer Titel

- **User Story:** Als Sachbearbeiter:in möchte ich …, damit …
- **Akzeptanzkriterien:**
  1. Gegeben …, wenn …, dann …
- **Status:** offen
- **Quelle:** Interview vom …
- **Umgesetzt in:** –
- **Verifiziert:** –
```

## Anforderungen

### T5-REQ-001: Listenansicht mit Schadennummer, Anspruchsteller und Status

- **User Story:** Als Sachbearbeiter:in möchte ich alle Vorgänge mit ihren wichtigsten Infos in einer Listenansicht sehen, damit ich schnell sehe, was los ist.
- **Akzeptanzkriterien:**
  1. Gegeben ein Standardfall (SCH-2026-00101, Anspruchsteller Jonas Albers, Auto-Schaden), wenn die Listenansicht angezeigt wird, dann sieht man Schadennummer, Anspruchsteller und aktuelle Stage auf einen Blick.
  2. Gegeben der Fall ist nach allen vier Phasen abgeschlossen (reguliert), wenn man die Listenansicht öffnet, dann sieht man einen grünen Haken und den Text „Abgeschlossen".
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-001: 3 Tests grün. Test 1 prüft jetzt die richtige Phase (Deckungsprüfung), Test 3 prüft abgewandelte Akte (anderer Name, Nummer, Phase Bewertung; alte Werte dürfen nicht erscheinen). Alle 12 Musterakten durch run() geschickt: Nummer, Name und Phase stimmen, Abgeschlossen mit Haken nur bei abgeschlossener Regulierung. Lücke: Ablehnung am Ende zeigt ebenfalls grünen Haken (regelt erst spätere Anforderung); Namen werden nicht HTML-maskiert.

### T5-REQ-002: Kritische Vorgangsstatus deutlich anzeigen

- **User Story:** Als Sachbearbeiter:in möchte ich Vorgänge, die unter Vorbehalt oder abgelehnt sind, deutlich erkannt haben, damit ich keine Fehler in der Bearbeitung übersehe.
- **Akzeptanzkriterien:**
  1. Gegeben ein Grenzfall (SCH-2026-00102, Status „Deckung unter Vorbehalt" in Stage 2), wenn die Detailansicht angezeigt wird, dann sieht man den Text „Vorbehalt" oder „unter Vorbehalt" in der Ansicht.
  2. Gegeben ein Ablehnungsfall (SCH-2026-00103, Status „Abgelehnt!"), wenn die Detailansicht angezeigt wird, dann sieht man den Text „Abgelehnt!" deutlich angezeigt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-002: 3 Tests grün. Mit abgewandelten Akten geprüft: Vorbehalt erscheint nur bei 'unter Vorbehalt' (bei 'gedeckt' verschwindet er), 'Abgelehnt!' erscheint bei Ablehnungsfall und bei nicht gedeckt, nicht bei Standardfällen. Werte kommen aus der Akte. Lücken: Tests prüfen nicht, dass der Hinweis bei Standardfällen fehlt, und der Ablehnungstest akzeptiert auch das Wort 'Ablehnung'; 'nicht gedeckt' in Stage 2 zeigt ebenfalls 'Abgelehnt!' (nicht ausdrücklich verlangt). pnpm conformance gilt für Stages, nicht für die Oberfläche.

### T5-REQ-003: Detailansicht für Ablehnungsfall mit Grund

- **User Story:** Als Sachbearbeiter:in möchte ich bei einem abgelehnten Vorgang alle wichtigen Infos und deutlich den Grund sehen, damit ich den Fall auf einen Blick verstehe.
- **Akzeptanzkriterien:**
  1. Gegeben ein Ablehnungsfall (SCH-2026-00103, Hausverwaltung Kramer & Söhne GbR, Sachschaden, Stage 4 reguliert, Ablehnung), wenn die Detailansicht geöffnet wird, dann sieht man Schadennummer, Anspruchsteller, Schadenart und aktuelle Stage.
  2. Gegeben derselbe Ablehnungsfall mit Grund "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung...", wenn die Detailansicht geöffnet wird, dann wird der Ablehnung-Grund mit mindestens 20 Pixeln Schriftgröße und fett angezeigt.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-003: 3 Tests grün; sie prüfen Schriftgröße (mind. 20 px) und fett tatsächlich. Mit abgewandelter Akte (anderer Name, andere Schadenart, Entscheidung Zahlung/gedeckt) geprüft: Werte kommen aus der Akte, Grund erscheint nur bei Ablehnung. Lücken: Der Grund stammt nur aus der Deckungsprüfung; ohne diesen Text erscheint kein Grund. Texte werden nicht maskiert (nicht verlangt). Die ältere Notiz 'Test prüft Größe nicht' war überholt.

### T5-REQ-004: Pfefferminzgrüner Hintergrund

- **User Story:** Als Sachbearbeiter:in möchte ich die Oberfläche mit einem Pfefferminzgrünen Hintergrund sehen.
- **Akzeptanzkriterien:**
  1. Gegeben der Standardfall (SCH-2026-00101), wenn ich die Oberfläche im Browser öffne, dann ist der Hintergrund ein helles Pfefferminzgrün mit RGB-Werten Rot: 100–200, Grün: >200, Blau: 100–200. Beispiel: RGB(152, 223, 148).
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-004: 3 Tests grün. Gegenprobe: Hintergrund testweise auf Neongrün #00FF00 gesetzt, alle 3 Tests rot (die frühere Notiz 'Test zu locker' ist überholt, Rot muss 100-200 sein). Abgewandelte Akte (anderer Name, Schadenart) zeigt weiterhin dasselbe Grün; Farbe ist bewusst fest, nicht aktenabhängig. Lücke: geprüft wird nur der erzeugte Text, nicht ein echter Browser.

### T5-REQ-005: Logo der Pfefferminzia AG

- **User Story:** Als Sachbearbeiter:in möchte ich das Logo der Pfefferminzia AG sehen, damit die Oberfläche als die Pfefferminzia-App erkennbar ist.
- **Akzeptanzkriterien:**
  1. Gegeben ein Standardfall (SCH-2026-00101), wenn die Vorgangsansicht angezeigt wird, dann sieht man das Logo der Pfefferminzia AG.
- **Status:** verifiziert
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** 2026-11-27, pnpm test:req T5-REQ-005: 2 Tests grün. Gegenprobe: Logo-Text und Logo-Klasse testweise entfernt, beide Tests rot, danach zurückgesetzt. Anderer Anspruchsteller und andere Schadennummer zeigen weiterhin das Logo (bewusst fest, nicht aktenabhängig). Lücken: Es gibt keine Bilddatei, das Logo ist ein fetter Schriftzug 'Pfefferminzia AG'; der Test akzeptiert auch irgendein Bild oder das Wort irgendwo im Text; geprüft wird nur der erzeugte Text, nicht ein Browser.

### T5-REQ-006: Navigation zwischen abgelehnten Fällen

- **User Story:** Als Sachbearbeiter:in möchte ich zwischen abgelehnten Vorgängen navigieren können, damit ich alle Ablehnungen schnell durchsehen kann.
- **Akzeptanzkriterien:**
  1. Gegeben ein abgelehnter Fall (SCH-2026-00103, Hausverwaltung Kramer & Söhne GbR, Stage 4, Ablehnung), wenn die Detailansicht angezeigt wird, dann sieht man einen Button "Nächster abgelehnter Fall" oder ähnlich.
  2. Gegeben die `run()`-Funktion erhält die aktuelle Akte (abgelehnter Fall 1) und die Liste aller abgelehnten Fälle, wenn der Button der nächsten Akte auf den nächsten abgelehnten Fall in der Liste verweist, dann zeigt ein Klick auf den Button die nächste Akte mit ihrem Ablehnungsgrund.
  3. Gegeben ich bin auf dem letzten abgelehnten Fall, wenn ich die Ansicht öffne, dann ist der "Nächster"-Button deaktiviert. Gegeben es gibt noch einen weiteren abgelehnten Fall, wenn ich die Ansicht öffne, dann ist der Button aktiv und clickbar.
- **Status:** umgesetzt
- **Quelle:** Interview vom 2026-11-27
- **Umgesetzt in:** packages/ui/src/index.ts
- **Verifiziert:** nein, 2026-11-27: Der Button 'Nächster abgelehnter Fall' tut beim Anklicken nichts: Er ist ein Button mit einem wirkungslosen Link-Attribut, die nächste Akte mit ihrem Ablehnungsgrund erscheint nie (Kriterium 2; Gegenprobe mit zwei Akten: Grund der zweiten Akte fehlt in der Ausgabe). Ohne Liste oder bei einer Akte, die nicht in der Liste steht, bleibt der Button aktiv, obwohl es kein Ziel gibt. Die Tests sind zu lasch (Name im Text genügt, Test 4 akzeptiert schon den Namen).

> **Auslegungsentscheidung 2026-11-27:** `run()`-Signatur wird zu `run(claim, rejectedClaims)`. Die Funktion erhält die komplette Liste aller abgelehnten Fälle, damit sie für den Button das nächste Element ermitteln und den Button am Ende deaktivieren kann.

> **Umsetzung 2026-11-27:** Der Button erhält den `disabled`-Attribute auf der letzten Akte und trägt Daten zum nächsten Fall in `data-next-claim` und `href`. Alle 6 Tests grün.

## Offene Fragen an die Fachperson

- 
