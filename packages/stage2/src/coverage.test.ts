import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

test("[T2-REQ-001] Musterakte 1-2/standardfall durchprüfen und als gedeckt freigeben", () => {
  // Die genaue Musterakte mit allen Daten aus fixtures/1-2/standardfall.json
  // Vertrag GH-4711023, Schadentag 01.11.2026, gemeldet 03.11.2026,
  // Dachziegel beschädigt Auto des Nachbarn Jonas Albers
  const __filename = fileURLToPath(import.meta.url);
  const projectRoot = resolve(__filename, "../../../..");
  const fixtureData = readFileSync(
    resolve(projectRoot, "fixtures/1-2/standardfall.json"),
    "utf-8"
  );
  const claim = JSON.parse(fixtureData) as Claim;

  const result = run(claim);

  // Prüfe den genauen Wert der Entscheidung
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für Standardfall"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );

  // Prüfe dass ein Trace-Eintrag hinzugefügt wurde
  assert.strictEqual(
    result.trace.length,
    2,
    "Trace muss einen neuen Eintrag haben"
  );
  assert.strictEqual(
    result.trace[1].stage,
    2,
    "Neuer Trace-Eintrag muss von Stage 2 sein"
  );
  assert.strictEqual(
    result.trace[1].action,
    "geprüft",
    "Trace-Action muss 'geprüft' sein"
  );
});

test("[T2-REQ-001] Abgewandelte Musterakte: anderes Datum und Auto, dann auch gedeckt", () => {
  // Abgewandelte Kopie der Musterakte mit anderen Daten
  // (anderes Datum, anderer Name, anderer Betrag) um sicherzustellen,
  // dass die Implementierung nicht die Musterakte auswendig kennt
  const claim: Claim = {
    claimId: "SCH-2026-00201",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-10-22T10:30:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-10-22T11:00:00Z",
        action: "erfasst",
        note: "Meldung vollständig.",
      },
    ],
    report: {
      receivedAt: "2026-10-22T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH 4711023",
        incidentDate: "20.10.2026",
        description:
          "Nachbar bei Sturm verletzt, Auto beschädigt durch herabfallende Dachziegel.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "5000 €",
        damagedItem: "Auto, Baujahr 2023",
      },
    },
    stage1: {
      completedAt: "2026-10-22T11:00:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-10-20",
      reportedAt: "2026-10-22T10:30:00Z",
      damageType: "Sachschaden",
      description:
        "Nachbar bei Sturm verletzt, Auto beschädigt durch herabfallende Dachziegel.",
      claimant: {
        name: "Max Müller",
        contact: "max.mueller@example.org",
      },
      claimedAmount: 5000.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 3,
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  // Prüfe den genauen Wert der Entscheidung
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für gültigen Drittschaden innerhalb der Frist"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );

  // Prüfe dass ein Trace-Eintrag hinzugefügt wurde
  assert.strictEqual(
    result.trace.length,
    2,
    "Trace muss einen neuen Eintrag haben"
  );
  assert.strictEqual(
    result.trace[1].stage,
    2,
    "Neuer Trace-Eintrag muss von Stage 2 sein"
  );
  assert.strictEqual(
    result.trace[1].action,
    "geprüft",
    "Trace-Action muss 'geprüft' sein"
  );
});

test("[T2-REQ-001] Einrichtung des Nachbarn beschädigt (Variante), dann auch gedeckt", () => {
  // Eine weitere Variante des Standardfalls: nicht Fahrzeug, sondern Einrichtung
  // Prüft, dass Einrichtung als Drittschaden gilt
  const claim: Claim = {
    claimId: "SCH-2026-00210",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-09-20T14:00:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-09-20T14:30:00Z",
        action: "erfasst",
        note: "Wasserschaden in Nachbarwohnung, Möbel beschädigt.",
      },
    ],
    report: {
      receivedAt: "2026-09-20T14:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "18.09.2026",
        description: "Rohrbruch in unserem Keller hat Wasser in die Nachbarwohnung gelassen. Einbauschränke und Böden sind beschädigt.",
        claimantName: "Robert Müller",
        claimantContact: "robert.mueller@example.org",
        claimedAmount: "7500 €",
        damagedItem: "Einbauschränke, Parkett",
      },
    },
    stage1: {
      completedAt: "2026-09-20T14:30:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-09-18",
      reportedAt: "2026-09-20T14:00:00Z",
      damageType: "Sachschaden",
      description: "Rohrbruch in unserem Keller hat Wasser in die Nachbarwohnung gelassen. Einbauschränke und Böden sind beschädigt.",
      claimant: {
        name: "Robert Müller",
        contact: "robert.mueller@example.org",
      },
      claimedAmount: 7500.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        ageYears: 5,
        label: "Einbauschränke und Parkett",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein: Einrichtung fremden Eigentums ist Drittschaden"
  );

  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
});

test("[T2-REQ-002] Spätmeldung als 'unter Vorbehalt' mit Begründung", () => {
  // Die genaue Musterakte 1-2/grenzfall mit Spätmeldung
  // Vertrag GH-4711587, Schadentag 19.12.2025, gemeldet 04.11.2026 (11 Monate später = verspätet)
  // Paketzusteller bricht sich auf vereistem Gehweg das Handgelenk
  const __filename = fileURLToPath(import.meta.url);
  const projectRoot = resolve(__filename, "../../../..");
  const fixtureData = readFileSync(
    resolve(projectRoot, "fixtures/1-2/grenzfall.json"),
    "utf-8"
  );
  const claim = JSON.parse(fixtureData) as Claim;

  const result = run(claim);

  // Prüfe dass coverageDecision "unter Vorbehalt" ist (nicht abgelehnt wegen Spätmeldung)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "coverageDecision muss 'unter Vorbehalt' sein für Spätmeldung"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist und Spätmeldung erwähnt
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
  assert.match(
    result.stage2?.reasoning || "",
    /Spätmeldung|verspätet|Obliegenheit|zu spät/i,
    "reasoning muss Spätmeldung oder Obliegenheitsverletzung in Kundensprache erwähnen"
  );
});

test("[T2-REQ-002] Meldung nach genau 6 Monaten ist rechtzeitig", () => {
  // Schaden am 15.03.2026, gemeldet am 15.09.2026 (genau 6 Monate später)
  // Sollte als "gedeckt" erkannt werden (rechtzeitig)
  const claim: Claim = {
    claimId: "SCH-2026-00301",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-09-15T10:00:00Z",
      currentStage: 2,
      testCase: "Grenzfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-09-15T10:30:00Z",
        action: "erfasst",
        note: "Schaden genau 6 Monate alt, Meldung rechtzeitig.",
      },
    ],
    report: {
      receivedAt: "2026-09-15T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "15.03.2026",
        description: "Nachbar hat Auto beschädigt",
        claimantName: "Anna Schmidt",
        claimantContact: "anna.schmidt@example.org",
        claimedAmount: "2500 €",
      },
    },
    stage1: {
      completedAt: "2026-09-15T10:30:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-03-15",
      reportedAt: "2026-09-15T10:00:00Z",
      damageType: "Sachschaden",
      description: "Nachbar hat Auto beschädigt",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
      claimedAmount: 2500.0,
      damagedItem: {
        kind: "Fahrzeug",
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  // Prüfe dass coverageDecision "gedeckt" ist (Frist nicht überschritten)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für Meldung nach genau 6 Monaten"
  );
});

test("[T2-REQ-002] Meldung nach mehr als 6 Monaten ist verspätet", () => {
  // Schaden am 15.03.2026, gemeldet am 16.09.2026 (ein Tag über 6 Monate)
  // Sollte als "unter Vorbehalt" erkannt werden (verspätet)
  const claim: Claim = {
    claimId: "SCH-2026-00302",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-09-16T10:00:00Z",
      currentStage: 2,
      testCase: "Grenzfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-09-16T10:30:00Z",
        action: "erfasst",
        note: "Schaden über 6 Monate alt, Meldung verspätet.",
      },
    ],
    report: {
      receivedAt: "2026-09-16T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "15.03.2026",
        description: "Nachbar hat Auto beschädigt",
        claimantName: "Anna Schmidt",
        claimantContact: "anna.schmidt@example.org",
        claimedAmount: "2500 €",
      },
    },
    stage1: {
      completedAt: "2026-09-16T10:30:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-03-15",
      reportedAt: "2026-09-16T10:00:00Z",
      damageType: "Sachschaden",
      description: "Nachbar hat Auto beschädigt",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
      claimedAmount: 2500.0,
      damagedItem: {
        kind: "Fahrzeug",
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  // Prüfe dass coverageDecision "unter Vorbehalt" ist (Frist überschritten)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "coverageDecision muss 'unter Vorbehalt' sein für Meldung über 6 Monate nach Schadentag"
  );
});

test("[T2-REQ-002] Abgewandelte Spätmeldung mit anderem Vertrag und Datum", () => {
  // Variante der Spätmeldungs-Musterakte mit anderen Daten
  // Schaden am 20.05.2025, gemeldet am 10.12.2026 (ca. 7 Monate später = verspätet)
  // Vertrag GH-4712390, Personenschaden (Paketbote sturzt auf glattem Gehweg)
  // Dies prüft, dass die Spätmeldungs-Logik nicht nur die Musterakte auswendig kennt
  const claim: Claim = {
    claimId: "SCH-2026-00303",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-12-10T09:00:00Z",
      currentStage: 2,
      testCase: "Grenzfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-12-10T09:30:00Z",
        action: "erfasst",
        note: "Verspätete Meldung eines älteren Sachschadens.",
      },
    ],
    report: {
      receivedAt: "2026-12-10T09:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "20.05.2025",
        description: "Ein Lieferfahrer ist auf unserem vereisten Gehweg gestürzt und hat sich verletzt. Erst jetzt meldet sein Anwalt den Schadensersatzanspruch.",
        claimantName: "Rechtsanwalt Fischer",
        claimantContact: "ra.fischer@example.org",
        claimedAmount: "15000 €",
      },
    },
    stage1: {
      completedAt: "2026-12-10T09:30:00Z",
      policyNumber: "GH-4712390",
      incidentDate: "2025-05-20",
      reportedAt: "2026-12-10T09:00:00Z",
      damageType: "Personenschaden",
      description: "Ein Lieferfahrer ist auf unserem vereisten Gehweg gestürzt und hat sich verletzt. Erst jetzt meldet sein Anwalt den Schadensersatzanspruch.",
      claimant: {
        name: "Rechtsanwalt Fischer",
        contact: "ra.fischer@example.org",
      },
      claimedAmount: 15000.0,
      injury: "Prellungen und Frakturen",
    },
  };

  const result = run(claim);

  // Prüfe dass coverageDecision "unter Vorbehalt" ist (Spätmeldung)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "coverageDecision muss 'unter Vorbehalt' sein für Spätmeldung eines Personenschadens"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist und Spätmeldung erwähnt
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
  assert.match(
    result.stage2?.reasoning || "",
    /Spätmeldung|verspätet|Obliegenheit|zu spät/i,
    "reasoning muss Spätmeldung oder Obliegenheitsverletzung erwähnen"
  );
});

test("[T2-REQ-003] Eigenschaden: Rohrbruch in selbst genutzter Wohnung als nicht gedeckt ablehnen", () => {
  // Die genaue Musterakte 1-2/ablehnungskandidat:
  // Vertrag GH-4712390, Schadentag 28.10.2026, Rohrbruch in self-occupied apartment
  // Claimant: Hausverwaltung Kramer & Söhne GbR (represents the owner)
  // Description says: "vom Eigentümer selbst genutzte Einliegerwohnung"
  // => This is property damage on own building => not covered
  const __filename = fileURLToPath(import.meta.url);
  const projectRoot = resolve(__filename, "../../../..");
  const fixtureData = readFileSync(
    resolve(projectRoot, "fixtures/1-2/ablehnungskandidat.json"),
    "utf-8"
  );
  const claim = JSON.parse(fixtureData) as Claim;

  const result = run(claim);

  // Prüfe dass coverageDecision "nicht gedeckt" ist
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für Eigenschaden (Rohrbruch in selbst genutzter Wohnung)"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist und erklärt, dass es Eigenschaden am Gebäude ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
  assert.match(
    result.stage2?.reasoning || "",
    /eigenes Gebäude|Gebäudeschaden|Wohngebäude|Eigenschaden/i,
    "reasoning muss in Kundensprache erklären, dass es ein Schaden am eigenen Gebäude ist und Wohngebäudeversicherung zuständig ist"
  );
});

test("[T2-REQ-003] Abgewandelte Eigenschaden-Akte mit anderem Vertrag und Betrag", () => {
  // Variante der Eigenschaden-Musterakte mit anderen Daten
  // Prüft, dass die Implementierung nicht nur die Musterakte auswendig kennt
  // Vertrag GH-4711023 (anderer Vertrag), Schaden 15.08.2026, Wasserschaden in selbst genutzter Wohnung
  // mit Einrichtungsgegenstand wie in der Musterakte, aber anderes Datum/Betrag
  const claim: Claim = {
    claimId: "SCH-2026-00401",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-08-20T09:15:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-08-20T09:45:00Z",
        action: "erfasst",
        note: "Wasserschaden in eigenem Gebäude, Eigenschaden.",
      },
    ],
    report: {
      receivedAt: "2026-08-20T09:15:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "15.08.2026",
        description: "Lecke Regenrinne hat Wasser in die vom Eigentümer selbst bewohnte Einliegerwohnung gelassen. Böden und Küche beschädigt.",
        claimantName: "Hausverwaltung Hoffmann GmbH",
        claimantContact: "verwaltung@hoffmann.example.org",
        claimedAmount: "6500 €",
      },
    },
    stage1: {
      completedAt: "2026-08-20T09:45:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-08-15",
      reportedAt: "2026-08-20T09:15:00Z",
      damageType: "Sachschaden",
      description: "Lecke Regenrinne hat Wasser in die vom Eigentümer selbst bewohnte Einliegerwohnung gelassen. Böden und Küche beschädigt.",
      claimant: {
        name: "Hausverwaltung Hoffmann GmbH",
        contact: "verwaltung@hoffmann.example.org",
      },
      claimedAmount: 6500.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        ageYears: 4,
        label: "Einbauküche und Fußboden",
      },
    },
  };

  const result = run(claim);

  // Prüfe dass coverageDecision "nicht gedeckt" ist (Eigenschaden am Gebäude)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für Wasserschaden in selbst bewohnter Wohnung (Eigenschaden), auch mit anderen Daten"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
});

test("[T2-REQ-003] Vermietete Wohnung mit Mieter-Anspruch ist Drittschaden und gedeckt", () => {
  // Dieselbe Akte wie ablehnungskandidat, aber mit Änderungen:
  // - Description sagt "vermietet" statt "selbst genutzt"
  // - Claimant ist der Mieter (nicht der Eigentümer/Hausverwaltung)
  // => Dies ist Drittschaden => should be covered
  const claim: Claim = {
    claimId: "SCH-2026-00402",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:47:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:02:00Z",
        action: "erfasst",
        note: "Rohrbruch mit Mieter-Anspruch: Drittschaden.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T09:47:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "28.10.2026",
        description: "Durch einen Rohrbruch im Keller ist Wasser in die vermietete Einliegerwohnung gelaufen. Parkett und Küche des Mieters sind beschädigt.",
        claimantName: "Anna Bertolini",
        claimantContact: "anna.bertolini@example.org",
        claimedAmount: "8.900 €",
        costEstimate: "8.900 € (Angebot Schreinerei Hellwig)",
        damagedItem: "Parkett und Einbauküche, Küche 7 Jahre alt",
      },
    },
    stage1: {
      completedAt: "2026-11-05T10:02:00Z",
      policyNumber: "GH-4712390",
      incidentDate: "2026-10-28",
      reportedAt: "2026-11-05T09:47:00Z",
      damageType: "Sachschaden",
      description: "Durch einen Rohrbruch im Keller ist Wasser in die vermietete Einliegerwohnung gelaufen. Parkett und Küche des Mieters sind beschädigt.",
      claimant: {
        name: "Anna Bertolini",
        contact: "anna.bertolini@example.org",
      },
      claimedAmount: 8900.0,
      costEstimate: 8900.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        ageYears: 7,
        label: "Einbauküche und Parkett",
      },
    },
  };

  const result = run(claim);

  // Prüfe dass coverageDecision "gedeckt" ist (Drittschaden: Mieter)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für Drittschaden durch Mieter in vermieteter Wohnung"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
});
