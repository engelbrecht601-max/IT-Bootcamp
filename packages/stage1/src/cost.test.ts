import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";

test("[T1-REQ-005] Kostenvoranschlag erfassen und normalisieren", async () => {
  // Arrange: Musterakte mit Kostenvoranschlag (Standardfall)
  const claim = {
    claimId: "SCH-2026-00101",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-03T08:12:00Z",
      currentStage: 1 as const,
    },
    trace: [],
    report: {
      receivedAt: "2026-11-03T08:12:00Z",
      channel: "Formular" as const,
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
        claimantName: "Jonas Albers",
        claimedAmount: "2.340 €",
        costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
        damagedItem: "Auto, Baujahr 2021",
      },
    },
  };

  // Act
  const result = await run(claim);

  // Assert
  assert.ok(result.stage1, "stage1 block should be created");
  assert.strictEqual(result.stage1.costEstimate, 2340.00, "costEstimate should be normalized to 2340.00");
  assert.strictEqual(result.stage1.claimedAmount, 2340.0, "claimedAmount should be normalized to 2340.0");
});

test("[T1-REQ-005] Kostenvoranschlag fehlt, Feld bleibt null", async () => {
  // Arrange: Musterakte ohne Kostenvoranschlag (Grenzfall - Personenschaden)
  const claim = {
    claimId: "SCH-2026-00102",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-04T14:05:00Z",
      currentStage: 1 as const,
    },
    trace: [],
    report: {
      receivedAt: "2026-11-04T14:05:00Z",
      channel: "Brief" as const,
      answers: {
        policyNumber: "GH4711587",
        incidentDate: "19.12.2025",
        description: "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen.",
        claimantName: "Emre Yıldız",
        claimantContact: "Kanzlei Vogt, kanzlei.vogt@example.org",
        injury: "Handgelenk gebrochen",
      },
    },
  };

  // Act
  const result = await run(claim);

  // Assert
  assert.ok(result.stage1, "stage1 block should be created");
  assert.ok(
    result.stage1.costEstimate === null || result.stage1.costEstimate === undefined,
    "costEstimate should be null or undefined when not provided"
  );
});

test("[T1-REQ-005] Kostenvoranschlag und Forderung unterschiedlich", async () => {
  // Arrange: Abgewandelte Akte mit unterschiedlichen Beträgen
  const claim = {
    claimId: "SCH-2026-00103",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:00:00Z",
      currentStage: 1 as const,
    },
    trace: [],
    report: {
      receivedAt: "2026-11-05T10:00:00Z",
      channel: "Formular" as const,
      answers: {
        policyNumber: "GH-4711100",
        incidentDate: "5.11.2026",
        description: "Rohrbuch in der Küche, Wasserschaden an Küchenmöbeln.",
        claimantName: "Max Müller",
        claimedAmount: "4.500 €",
        costEstimate: "5.000 € (Kostenvoranschlag Sanitär Meier)",
        damagedItem: "Küchenmöbel",
      },
    },
  };

  // Act
  const result = await run(claim);

  // Assert
  assert.ok(result.stage1, "stage1 block should be created");
  assert.strictEqual(result.stage1.costEstimate, 5000.00, "costEstimate should be 5000.00");
  assert.strictEqual(result.stage1.claimedAmount, 4500.00, "claimedAmount should be 4500.00");
  assert.notStrictEqual(result.stage1.costEstimate, result.stage1.claimedAmount, "costEstimate and claimedAmount should be different");
});
