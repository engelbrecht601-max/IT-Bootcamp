import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Base fixture for detail view tests
const baseDetailFixture: Claim = {
  claimId: "SCH-2026-00102",
  meta: {
    contractVersion: "1.1.0",
    createdAt: "2025-12-19T08:12:00Z",
    currentStage: 1,
    testCase: "Standardfall",
  },
  trace: [
    {
      stage: 1,
      at: "2025-12-19T08:40:00Z",
      action: "erfasst",
      note: "Meldung vollständig.",
    },
  ],
  report: {
    receivedAt: "2026-11-04T10:30:00Z",
    channel: "Formular",
    answers: {
      policyNumber: "gh 4711024",
      incidentDate: "19.12.2025",
      description: "Schaden am Gebäude.",
      claimantName: "Test Claimant",
      claimantContact: "test@example.org",
      claimedAmount: "5.000 €",
      costEstimate: "5.000,00 €",
      damagedItem: "Gebäude",
    },
  },
  stage1: {
    completedAt: "2025-12-19T08:40:00Z",
    policyNumber: "GH-4711024",
    incidentDate: "2025-12-19",
    reportedAt: "2026-11-04T10:30:00Z",
    damageType: "Sachschaden",
    description: "Schaden am Gebäude.",
    claimant: {
      name: "Test Claimant",
      contact: "test@example.org",
    },
    claimedAmount: 5000.0,
    costEstimate: 5000.0,
    damagedItem: {
      kind: "Gebäude",
      ageYears: 20,
      label: "Wohnhaus",
    },
  },
};

test("[T5-REQ-002] Detailansicht zeigt Schadendatum und Meldedatum in deutschem Format", async () => {
  // T5-REQ-002: Given a case SCH-2026-00102 with damage date 19.12.2025 and report date 04.11.2026,
  // when I open the detail view, then I see both dates in German format (19.12.2025 and 04.11.2026)
  const html = run(baseDetailFixture);

  // Check that the HTML contains the damage date in German format (19.12.2025)
  assert.match(html, /19\.12\.2025/);

  // Check that the HTML contains the report date in German format (04.11.2026)
  assert.match(html, /04\.11\.2026/);
});

test("[T5-REQ-002] Detailansicht funktioniert mit abweichenden Daten (anderes Datum)", async () => {
  // Modified copy of the base detail fixture with different dates:
  // - Different damage date (01.01.2026)
  // - Different report date (15.01.2026)
  const modifiedCase: Claim = {
    ...baseDetailFixture,
    claimId: "SCH-2026-00103",
    meta: {
      ...baseDetailFixture.meta,
      createdAt: "2026-01-01T08:00:00Z",
    },
    report: {
      ...baseDetailFixture.report!,
      receivedAt: "2026-01-15T14:00:00Z",
      answers: {
        ...baseDetailFixture.report!.answers,
        incidentDate: "1.1.2026",
      },
    },
    stage1: {
      ...baseDetailFixture.stage1!,
      incidentDate: "2026-01-01",
      reportedAt: "2026-01-15T14:00:00Z",
    },
  };

  const html = run(modifiedCase);

  // Check that the HTML contains the modified damage date (01.01.2026)
  assert.match(html, /01\.01\.2026/);

  // Check that the HTML contains the modified report date (15.01.2026)
  assert.match(html, /15\.01\.2026/);

  // Check that the claim ID is correct
  assert.match(html, /SCH-2026-00103/);
});
