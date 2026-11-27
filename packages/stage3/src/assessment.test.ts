import { test } from "node:test";
import assert from "node:assert/strict";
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

test("[T3-REQ-002] Personenschadenbewertung: Schmerzensgeld × Haftungsquote − Selbstbehalt (3.000 € × 50% − 250 € = 1.250 €)", () => {
  // Gegeben: Ein Personenschaden mit Schmerzensgeld 3.000 €, Haftungsquote 50%, Selbstbehalt 250 €
  const claim: Claim = {
    claimId: "SCH-2026-00102",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-04T14:05:00Z",
      currentStage: 3,
      testCase: "Grenzfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-04T14:30:00Z",
        action: "erfasst",
        note: "Spätmeldung: rund elf Monate nach dem Schaden.",
      },
      {
        stage: 2,
        at: "2026-11-06T16:20:00Z",
        action: "geprüft",
        note: "Deckung unter Vorbehalt wegen Spätmeldung.",
      },
    ],
    report: {
      receivedAt: "2026-11-04T14:05:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH4711587",
        incidentDate: "19.12.2025",
        description:
          "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen.",
        claimantName: "Emre Yıldız",
        claimantContact: "Kanzlei Vogt, kanzlei.vogt@example.org",
        injury: "Handgelenk gebrochen",
      },
    },
    stage1: {
      completedAt: "2026-11-04T14:30:00Z",
      policyNumber: "GH-4711587",
      incidentDate: "2025-12-19",
      reportedAt: "2026-11-04T14:05:00Z",
      damageType: "Personenschaden",
      description:
        "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen.",
      claimant: {
        name: "Emre Yıldız",
        contact: "Kanzlei Vogt, kanzlei.vogt@example.org",
      },
      injury: "Handgelenk gebrochen",
    },
    stage2: {
      completedAt: "2026-11-06T16:20:00Z",
      coverageDecision: "unter Vorbehalt",
      reasoning:
        "Der Vertrag bestand am Schadentag, der Schaden ist gedeckt.",
      deductible: 250.0,
      schmerzensgeldAmount: 3000.0,
      haftungsquotePercent: 0.5,
    } as any,
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit (3.000 € × 50% − 250 €) = 1.250 € berechnet
  assert.equal(result.stage3?.assessedAmount, 1250.0);

  // Und: Die Berechnung wird aufgezeichnet
  assert.equal(
    result.stage3?.calculation,
    "3.000,00 € Schmerzensgeld × 50 % Haftungsquote = 1.500,00 € − 250,00 € SB = 1.250,00 €"
  );

  // Und: Ein Trace-Eintrag mit action "bewertet" wird hinzugefügt
  const latestTrace = result.trace[result.trace.length - 1];
  assert.equal(latestTrace.stage, 3);
  assert.equal(latestTrace.action, "bewertet");
});

test("[T3-REQ-002] Personenschadenbewertung: Abgewandelter Fall (5.000 € Schmerzensgeld × 75% − 150 € = 3.600 €)", () => {
  // Gegeben: Ein Personenschaden mit Schmerzensgeld 5.000 €, Haftungsquote 75%, Selbstbehalt 150 €
  const claim: Claim = {
    claimId: "SCH-2026-00301",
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
      description: "Personenschaden durch Sturz",
      claimant: {
        name: "Test Person",
        contact: "test@example.org",
      },
      injury: "Unterschenkelbruch",
    },
    stage2: {
      completedAt: "2026-11-05T11:00:00Z",
      coverageDecision: "gedeckt",
      deductible: 150.0,
      schmerzensgeldAmount: 5000.0,
      haftungsquotePercent: 0.75,
    } as any,
  };

  // Wenn: Die Bewertung durchgeführt wird
  const result = run(claim);

  // Dann: Der Versicherungsanteil wird mit (5.000 € × 75% − 150 €) = 3.600 € berechnet
  assert.equal(result.stage3?.assessedAmount, 3600.0);

  // Und: Die Berechnung wird aufgezeichnet
  assert.equal(
    result.stage3?.calculation,
    "5.000,00 € Schmerzensgeld × 75 % Haftungsquote = 3.750,00 € − 150,00 € SB = 3.600,00 €"
  );
});
