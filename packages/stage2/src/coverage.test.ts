import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

test("[T2-REQ-001] Vertrag bestand, Drittschaden, Meldung zeitnah, dann gedeckt", () => {
  // Abgewandelte Kopie der Musterakte mit anderen Daten
  // (anderes Datum, anderer Betrag) um sicherzustellen,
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

test("[T2-REQ-001] Vertrag unbekannt, dann nicht gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00202",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-10-22T10:30:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-10-22T11:00:00Z",
        action: "erfasst",
        note: "Unbekannte Vertragsnummer.",
      },
    ],
    report: {
      receivedAt: "2026-10-22T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-9999999",
        incidentDate: "20.10.2026",
        description: "Nachbar verletzt durch Dachziegel.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "5000 €",
        damagedItem: "Auto",
      },
    },
    stage1: {
      completedAt: "2026-10-22T11:00:00Z",
      policyNumber: "GH-9999999",
      incidentDate: "2026-10-20",
      reportedAt: "2026-10-22T10:30:00Z",
      damageType: "Sachschaden",
      description: "Nachbar verletzt durch Dachziegel.",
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

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für unbekannte Vertragsnummer"
  );
});

test("[T2-REQ-001] Vertrag beendet am Schadentag, dann nicht gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00203",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:30:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T11:00:00Z",
        action: "erfasst",
        note: "Vertrag war bereits beendet.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4700001",
        incidentDate: "15.01.2024",
        description: "Auto des Nachbarn beschädigt.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "2000 €",
        damagedItem: "Auto",
      },
    },
    stage1: {
      completedAt: "2026-11-05T11:00:00Z",
      policyNumber: "GH-4700001",
      incidentDate: "2024-01-15",
      reportedAt: "2026-11-05T10:30:00Z",
      damageType: "Sachschaden",
      description: "Auto des Nachbarn beschädigt.",
      claimant: {
        name: "Max Müller",
        contact: "max.mueller@example.org",
      },
      claimedAmount: 2000.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 3,
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für beendeten Vertrag"
  );
});

test("[T2-REQ-001] Gebäudeteil beschädigt, kein Drittschaden, dann nicht gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00204",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:30:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T11:00:00Z",
        action: "erfasst",
        note: "Schaden am versicherten Gebäude selbst.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "28.10.2026",
        description: "Dachschaden durch Sturm.",
        claimantName: "Hausverwaltung",
        claimantContact: "info@example.org",
        claimedAmount: "15000 €",
        damagedItem: "Dach",
      },
    },
    stage1: {
      completedAt: "2026-11-05T11:00:00Z",
      policyNumber: "GH-4712390",
      incidentDate: "2026-10-28",
      reportedAt: "2026-11-05T09:47:00Z",
      damageType: "Sachschaden",
      description: "Dachschaden durch Sturm.",
      claimant: {
        name: "Hausverwaltung",
        contact: "info@example.org",
      },
      claimedAmount: 15000.0,
      damagedItem: {
        kind: "Gebäudeteil",
        ageYears: 25,
        label: "Dach",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für Schaden am versicherten Gebäude selbst (Gebäudeteil, kein Drittschaden)"
  );
});

test("[T2-REQ-001] Meldung nach 180 Tagen, dann nicht gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00205",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:30:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T11:00:00Z",
        action: "erfasst",
        note: "Spätmeldung über 6 Monate.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:30:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "07.05.2026",
        description: "Auto des Nachbarn beschädigt durch Dachziegel.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "3500 €",
        damagedItem: "Auto, Baujahr 2020",
      },
    },
    stage1: {
      completedAt: "2026-11-05T11:00:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-05-07",
      reportedAt: "2026-11-05T08:12:00Z",
      damageType: "Sachschaden",
      description: "Auto des Nachbarn beschädigt durch Dachziegel.",
      claimant: {
        name: "Max Müller",
        contact: "max.mueller@example.org",
      },
      claimedAmount: 3500.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 6,
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für Meldung nach 180 Tagen (von 2026-05-07 bis 2026-11-05 sind über 180 Tage)"
  );
});

test("[T2-REQ-001] Schadentag vor Vertragsbeginn, dann nicht gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00206",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:30:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T11:00:00Z",
        action: "erfasst",
        note: "Schaden vor Vertragsbeginn.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711587",
        incidentDate: "10.01.2021",
        description: "Auto des Nachbarn beschädigt.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "2000 €",
        damagedItem: "Auto",
      },
    },
    stage1: {
      completedAt: "2026-11-05T11:00:00Z",
      policyNumber: "GH-4711587",
      incidentDate: "2021-01-10",
      reportedAt: "2026-11-05T10:30:00Z",
      damageType: "Sachschaden",
      description: "Auto des Nachbarn beschädigt.",
      claimant: {
        name: "Max Müller",
        contact: "max.mueller@example.org",
      },
      claimedAmount: 2000.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 3,
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für Schadentag vor Vertragsbeginn (Vertrag GH-4711587 begann 2021-01-15, Schaden 2021-01-10)"
  );
});

test("[T2-REQ-001] Personenschaden, dann nicht gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00207",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:30:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T11:00:00Z",
        action: "erfasst",
        note: "Personenschaden ist kein Drittschaden.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:30:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "03.11.2026",
        description: "Nachbar auf der Baustelle verletzt.",
        claimantName: "Anwalt Nachbar",
        claimantContact: "anwalt@example.org",
        injury: "Schädel-Hirn-Trauma",
      },
    },
    stage1: {
      completedAt: "2026-11-05T11:00:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-11-03",
      reportedAt: "2026-11-05T10:30:00Z",
      damageType: "Personenschaden",
      description: "Nachbar auf der Baustelle verletzt.",
      claimant: {
        name: "Anwalt Nachbar",
        contact: "anwalt@example.org",
      },
      injury: "Schädel-Hirn-Trauma",
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein für Personenschaden (kein versicherter Drittschaden)"
  );
});

test("[T2-REQ-001] Meldung genau nach 180 Tagen, dann gedeckt", () => {
  const claim: Claim = {
    claimId: "SCH-2026-00208",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-23T10:30:00Z",
      currentStage: 2,
      testCase: "Grenzfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-23T11:00:00Z",
        action: "erfasst",
        note: "Grenzfall: Meldung genau am 180. Tag.",
      },
    ],
    report: {
      receivedAt: "2026-11-23T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "27.05.2026",
        description: "Auto des Nachbarn beschädigt.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "2500 €",
        damagedItem: "Auto",
      },
    },
    stage1: {
      completedAt: "2026-11-23T11:00:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-05-27",
      reportedAt: "2026-11-23T10:30:00Z",
      damageType: "Sachschaden",
      description: "Auto des Nachbarn beschädigt.",
      claimant: {
        name: "Max Müller",
        contact: "max.mueller@example.org",
      },
      claimedAmount: 2500.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 4,
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für Meldung genau innerhalb der 180-Tage-Frist (27.05.2026 bis 23.11.2026 = 180 Tage)"
  );
});

test("[T2-REQ-001] Gebäudeteil des Nachbarn beschädigt, kein Drittschaden nach Auslegung, dann nicht gedeckt", () => {
  // Prüft, dass die Auslegungsentscheidung umgesetzt ist:
  // Gebäudeteile (z.B. Fenster) sind NICHT versicherte Drittschäden,
  // sondern nur Fahrzeuge und Einrichtungsgegenstände
  const claim: Claim = {
    claimId: "SCH-2026-00209",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-10-15T09:00:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-10-15T09:30:00Z",
        action: "erfasst",
        note: "Nachbargrundstück beschädigt, Gebäudeteil.",
      },
    ],
    report: {
      receivedAt: "2026-10-15T09:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "13.10.2026",
        description: "Bei Reparaturarbeiten am Dach ist ein Ziegel auf das Nachbargrundstück gefallen und hat ein Fenster zerstört.",
        claimantName: "Anna Schmidt",
        claimantContact: "anna.schmidt@example.org",
        claimedAmount: "1200 €",
        damagedItem: "Fenster Nachbarhaus",
      },
    },
    stage1: {
      completedAt: "2026-10-15T09:30:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-10-13",
      reportedAt: "2026-10-15T09:00:00Z",
      damageType: "Sachschaden",
      description: "Bei Reparaturarbeiten am Dach ist ein Ziegel auf das Nachbargrundstück gefallen und hat ein Fenster zerstört.",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
      claimedAmount: 1200.0,
      damagedItem: {
        kind: "Gebäudeteil",
        ageYears: 8,
        label: "Fenster Nachbarhaus",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "coverageDecision muss 'nicht gedeckt' sein: Gebäudeteile sind nach Auslegungsentscheidung NICHT versicherte Drittschäden"
  );
});

test("[T2-REQ-001] Einrichtung des Nachbarn beschädigt, Drittschaden, dann gedeckt", () => {
  // Prüft, dass die Auslegungsentscheidung umgesetzt ist:
  // Einrichtung ist Drittschaden, wenn sie fremdes Eigentum ist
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
    "coverageDecision muss 'gedeckt' sein: Einrichtung fremden Eigentums ist Drittschaden nach Auslegungsentscheidung"
  );
});
