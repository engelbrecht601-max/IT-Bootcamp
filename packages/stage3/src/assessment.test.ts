import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

test("[T3-REQ-001] Sachschadenbewertung: Kostenvoranschlag minus Selbstbehalt berechnet", () => {
  // Gegeben: Ein Schaden mit KVA 2.340 €, gedeckt, SB 250 €
  const claim: Claim = {
    claimId: "SCH-2026-00101",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-03T08:12:00Z",
      currentStage: 3,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-03T08:40:00Z",
        action: "erfasst",
        note: "Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor.",
      },
      {
        stage: 2,
        at: "2026-11-04T10:15:00Z",
        action: "geprüft",
        note: "Deckung bestätigt, Selbstbehalt 250 €.",
      },
    ],
    report: {
      receivedAt: "2026-11-03T08:12:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description:
          "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
        claimantName: "Jonas Albers",
        claimantContact: "jonas.albers@example.org",
        claimedAmount: "2.340 €",
        costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
        damagedItem: "Auto, Baujahr 2021",
      },
    },
    stage1: {
      completedAt: "2026-11-03T08:40:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-03T08:12:00Z",
      damageType: "Sachschaden",
      description:
        "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
      claimant: {
        name: "Jonas Albers",
        contact: "jonas.albers@example.org",
      },
      claimedAmount: 2340.0,
      costEstimate: 2340.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 5,
        label: "Auto",
      },
    },
    stage2: {
      completedAt: "2026-11-04T10:15:00Z",
      coverageDecision: "gedeckt",
      reasoning:
        "Vertrag bestand am Schadentag. Ein vom Gebäude herabfallender Dachziegel ist ein typischer Gebäudehaftpflichtschaden gegenüber Dritten.",
      deductible: 250.0,
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 2.090 € berechnet
  assert.equal(result.stage3?.assessedAmount, 2090.0);

  // Und: Die Berechnung wird aufgezeichnet
  assert.equal(
    result.stage3?.calculation,
    "2.340,00 € KVA − 250,00 € SB = 2.090,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-001] Sachschadenbewertung: Abgewandelter Kostenvoranschlag (5.000 € KVA, 500 € SB = 4.500 €)", () => {
  // Gegeben: Ein Schaden mit KVA 5.000 €, gedeckt, SB 500 €
  const claim: Claim = {
    claimId: "SCH-2026-00202",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T09:30:00Z",
        action: "erfasst",
      },
      {
        stage: 2,
        at: "2026-11-05T10:00:00Z",
        action: "geprüft",
      },
    ],
    stage1: {
      completedAt: "2026-11-05T09:30:00Z",
      policyNumber: "GH-9999999",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-05T09:00:00Z",
      damageType: "Sachschaden",
      description: "Wasserschaden",
      claimant: {
        name: "Test Person",
        contact: "test@example.org",
      },
      claimedAmount: 5000.0,
      costEstimate: 5000.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        label: "Möbel",
      },
    },
    stage2: {
      completedAt: "2026-11-05T10:00:00Z",
      coverageDecision: "gedeckt",
      deductible: 500.0,
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 4.500 € berechnet
  assert.equal(result.stage3?.assessedAmount, 4500.0);

  // Und: Die Berechnung wird aufgezeichnet
  assert.equal(
    result.stage3?.calculation,
    "5.000,00 € KVA − 500,00 € SB = 4.500,00 €"
  );
});

test("[T3-REQ-002] Personenschadenbewertung: Grenzfall mit Handgelenk und Winterdienst-Hinweis (1.250 €)", () => {
  // Gegeben: Ein Personenschaden mit der Verletzung "Handgelenk gebrochen" (3.000 € per Tabelle),
  // dem Hinweis der Deckungsprüfung "Winterdienst war per Mietvertrag an die Mieter im Erdgeschoss übertragen." (50% Haftungsquote)
  // und Selbstbehalt 250 €, ohne dass Schmerzensgeld oder Haftungsquote in der Akte vorab stehen
  const fixtureText = readFileSync(
    "/home/node/desks/luka/fixtures/2-3/grenzfall.json",
    "utf-8"
  );
  const claim: Claim = JSON.parse(fixtureText);

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 1.250 € berechnet
  assert.equal(result.stage3?.assessedAmount, 1250.0);

  // Und: Die Berechnung wird aufgezeichnet mit genau diesem Text
  assert.equal(
    result.stage3?.calculation,
    "3.000,00 € Schmerzensgeld (Handgelenk) × 50 % Haftungsquote = 1.500,00 € − 250,00 € SB = 1.250,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-002] Personenschadenbewertung: Prellung mit 100% Haftungsquote (ohne Winterdienst-Hinweis)", () => {
  // Gegeben: Ein Personenschaden mit der Verletzung "Prellung" (500 € per Tabelle),
  // OHNE Hinweis auf Winterdienst (also 100% Haftungsquote) und Selbstbehalt 200 €
  const claim: Claim = {
    claimId: "SCH-2026-00401",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:30:00Z",
        action: "erfasst",
      },
      {
        stage: 2,
        at: "2026-11-05T11:00:00Z",
        action: "geprüft",
      },
    ],
    stage1: {
      completedAt: "2026-11-05T10:30:00Z",
      policyNumber: "GH-9999999",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-05T10:00:00Z",
      damageType: "Personenschaden",
      description: "Personenschaden durch Sturz auf nasser Fläche",
      claimant: {
        name: "Test Person",
        contact: "test@example.org",
      },
      injury: "Prellung",
    },
    stage2: {
      completedAt: "2026-11-05T11:00:00Z",
      coverageDecision: "gedeckt",
      deductible: 200.0,
      hints: [],
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit (500 € × 100% − 200 €) = 300 € berechnet
  assert.equal(result.stage3?.assessedAmount, 300.0);

  // Und: Die Berechnung wird aufgezeichnet mit dem Schmerzensgeld für Prellung
  assert.equal(
    result.stage3?.calculation,
    "500,00 € Schmerzensgeld (Prellung) × 100 % Haftungsquote = 500,00 € − 200,00 € SB = 300,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-002] Personenschadenbewertung: Armbruch mit 50% Haftungsquote", () => {
  // Gegeben: Ein Personenschaden mit der Verletzung "Arm gebrochen" (3.000 € per Tabelle),
  // mit Hinweis auf Winterdienst (50% Haftungsquote) und Selbstbehalt 300 €
  const claim: Claim = {
    claimId: "SCH-2026-00501",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T12:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T12:30:00Z",
        action: "erfasst",
      },
      {
        stage: 2,
        at: "2026-11-05T13:00:00Z",
        action: "geprüft",
      },
    ],
    stage1: {
      completedAt: "2026-11-05T12:30:00Z",
      policyNumber: "GH-9999888",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-05T12:00:00Z",
      damageType: "Personenschaden",
      description: "Personenschaden durch Sturz auf vereister Treppe",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna@example.org",
      },
      injury: "Arm gebrochen",
    },
    stage2: {
      completedAt: "2026-11-05T13:00:00Z",
      coverageDecision: "gedeckt",
      deductible: 300.0,
      hints: [
        "Winterdienst war per Mietvertrag an die Mieter im Erdgeschoss übertragen.",
      ],
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit (3.000 € × 50% − 300 €) = 1.200 € berechnet
  assert.equal(result.stage3?.assessedAmount, 1200.0);

  // Und: Die Berechnung wird aufgezeichnet mit genauem Text
  assert.equal(
    result.stage3?.calculation,
    "3.000,00 € Schmerzensgeld (Arm) × 50 % Haftungsquote = 1.500,00 € − 300,00 € SB = 1.200,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-003] Bewertung bei nicht gedecktem Schaden: Ablehnungskandidat mit 8.900 €", () => {
  // Gegeben: Ein Schaden mit Deckungsentscheidung "nicht gedeckt" und Forderung 8.900 €
  const fixtureText = readFileSync(
    "/home/node/desks/luka/fixtures/2-3/ablehnungskandidat.json",
    "utf-8"
  );
  const claim: Claim = JSON.parse(fixtureText);

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 0 € berechnet
  assert.equal(result.stage3?.assessedAmount, 0.0);

  // Und: Die Berechnung wird aufgezeichnet
  assert.equal(
    result.stage3?.calculation,
    "Forderung 8.900,00 € − nicht gedeckt, anerkannt 0,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-003] Bewertung bei nicht gedecktem Schaden: Abgewandelter Fall mit 5.500 €", () => {
  // Gegeben: Ein Schaden mit Deckungsentscheidung "nicht gedeckt" und Forderung 5.500 €
  const claim: Claim = {
    claimId: "SCH-2026-00601",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-06T10:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-06T10:30:00Z",
        action: "erfasst",
      },
      {
        stage: 2,
        at: "2026-11-06T11:00:00Z",
        action: "geprüft",
      },
    ],
    report: {
      receivedAt: "2026-11-06T10:00:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH-9999777",
        incidentDate: "2026-11-01",
        description: "Sachschaden nicht gedeckt",
        claimantName: "Test Claimant",
        claimantContact: "test@example.org",
        claimedAmount: "5.500 €",
      },
    },
    stage1: {
      completedAt: "2026-11-06T10:30:00Z",
      policyNumber: "GH-9999777",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-06T10:00:00Z",
      damageType: "Sachschaden",
      description: "Sachschaden nicht gedeckt",
      claimant: {
        name: "Test Claimant",
        contact: "test@example.org",
      },
      claimedAmount: 5500.0,
      costEstimate: 5500.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        label: "Möbel",
      },
    },
    stage2: {
      completedAt: "2026-11-06T11:00:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Dieser Schaden ist nicht versichert.",
      deductible: 250.0,
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 0 € berechnet
  assert.equal(result.stage3?.assessedAmount, 0.0);

  // Und: Die Berechnung wird aufgezeichnet mit dem genau ermittelten Betrag
  assert.equal(
    result.stage3?.calculation,
    "Forderung 5.500,00 € − nicht gedeckt, anerkannt 0,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-004] Personenschadenbewertung mit Mitverantwortung und Forderungs-Deckel: Schmerzensgeld 3.000 € mit 50% Quote, Forderung 1.200 €, SB 250 € = 950 €", () => {
  // Gegeben: Ein Personenschaden mit Schmerzensgeld 3.000 € (von Handgelenk-Verletzung),
  // Haftungsquote 50 % (von Winterdienst-Hinweis), Forderung 1.200 € und Selbstbehalt 250 €
  const claim: Claim = {
    claimId: "SCH-2026-00701",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-07T10:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-07T10:30:00Z",
        action: "erfasst",
      },
      {
        stage: 2,
        at: "2026-11-07T11:00:00Z",
        action: "geprüft",
      },
    ],
    stage1: {
      completedAt: "2026-11-07T10:30:00Z",
      policyNumber: "GH-9999666",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-07T10:00:00Z",
      damageType: "Personenschaden",
      description: "Personenschaden durch Sturz auf vereister Treppe",
      claimant: {
        name: "Test Claimant",
        contact: "test@example.org",
      },
      claimedAmount: 1200.0,
      injury: "Handgelenk gebrochen",
    },
    stage2: {
      completedAt: "2026-11-07T11:00:00Z",
      coverageDecision: "gedeckt",
      deductible: 250.0,
      hints: [
        "Winterdienst war per Mietvertrag an die Mieter im Erdgeschoss übertragen.",
      ],
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 950 € berechnet
  // (3.000 € × 50 % = 1.500 € → gedeckelt auf 1.200 € − 250 € = 950 €)
  assert.equal(result.stage3?.assessedAmount, 950.0);

  // Und: Die Berechnung wird aufgezeichnet mit dem Forderungs-Deckel
  assert.equal(
    result.stage3?.calculation,
    "3.000,00 € Schmerzensgeld (Handgelenk) × 50 % Haftungsquote = 1.500,00 € → gedeckelt auf Forderung 1.200,00 € − 250,00 € SB = 950,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-004] Personenschadenbewertung mit Mitverantwortung und Forderungs-Deckel: Abgewandelter Fall Arm 3.000 € mit 100% Quote, Forderung 1.000 €, SB 150 € = 850 €", () => {
  // Gegeben: Ein Personenschaden mit Schmerzensgeld 3.000 € (von Arm-Bruch),
  // Haftungsquote 100 % (kein Winterdienst-Hinweis), Forderung 1.000 € und Selbstbehalt 150 €,
  // wobei die berechnete Summe deutlich über der Forderung liegt und somit gedeckelt wird
  const claim: Claim = {
    claimId: "SCH-2026-00702",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-07T12:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-07T12:30:00Z",
        action: "erfasst",
      },
      {
        stage: 2,
        at: "2026-11-07T13:00:00Z",
        action: "geprüft",
      },
    ],
    stage1: {
      completedAt: "2026-11-07T12:30:00Z",
      policyNumber: "GH-9999555",
      incidentDate: "2026-11-06",
      reportedAt: "2026-11-07T12:00:00Z",
      damageType: "Personenschaden",
      description: "Personenschaden durch Sturz auf Treppe",
      claimant: {
        name: "Test Claimant 2",
        contact: "test2@example.org",
      },
      claimedAmount: 1000.0,
      injury: "Arm",
    },
    stage2: {
      completedAt: "2026-11-07T13:00:00Z",
      coverageDecision: "gedeckt",
      deductible: 150.0,
      hints: [],
    },
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit 850 € berechnet
  // (3.000 € × 100 % = 3.000 € → gedeckelt auf Forderung 1.000 € − 150 € = 850 €)
  assert.equal(result.stage3?.assessedAmount, 850.0);

  // Und: Die Berechnung wird aufgezeichnet mit dem Forderungs-Deckel
  assert.equal(
    result.stage3?.calculation,
    "3.000,00 € Schmerzensgeld (Arm) × 100 % Haftungsquote = 3.000,00 € → gedeckelt auf Forderung 1.000,00 € − 150,00 € SB = 850,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});
