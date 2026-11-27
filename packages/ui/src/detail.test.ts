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

test("[T5-REQ-003] Abgelehnter Vorgang zeigt rote Kennzeichnung in Detailansicht", async () => {
  // T5-REQ-003: Given a rejected claim SCH-2026-00103 with reason "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung."
  // When I open the detail view, then the claim header is highlighted in red and the reason is visible next to or under the status line
  const rejectedCase: Claim = {
    ...baseDetailFixture,
    claimId: "SCH-2026-00103",
    meta: {
      ...baseDetailFixture.meta,
      currentStage: 2,
    },
    stage2: {
      completedAt: "2026-11-05T14:45:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
      deductible: 250.0,
    },
  };

  const html = run(rejectedCase);

  // Check that the HTML contains red styling indicator
  assert.match(html, /red|background-color: red|background.*red|rot/i);

  // Check that the HTML contains the rejection reason
  assert.match(
    html,
    /Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung/
  );

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00103/);
});

test("[T5-REQ-003] Abgelehnter Vorgang funktioniert mit abweichender Begründung", async () => {
  // Modified copy of rejected case with different rejection reason:
  // - Different claim ID (SCH-2026-00104)
  // - Different damage type (Personenschaden)
  // - Different rejection reason
  const differentRejectCase: Claim = {
    ...baseDetailFixture,
    claimId: "SCH-2026-00104",
    meta: {
      ...baseDetailFixture.meta,
      currentStage: 2,
    },
    stage1: {
      ...baseDetailFixture.stage1!,
      damageType: "Personenschaden",
      description: "Besucher hat auf der Treppe des Mietshauses einen Sturz gehabt.",
      injury: "Beinserienbuch mit Bruch",
      claimant: {
        name: "Dr. Petra Müller",
        contact: "petra.mueller@example.org",
      },
    },
    stage2: {
      completedAt: "2026-11-06T10:30:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Die Haftung für Treppenstürze ist ausgeschlossen. Der Versicherte hat nicht dafür gesorgt, dass die Treppe in verkehrssicherer Weise begehbar war.",
      deductible: 250.0,
    },
  };

  const html = run(differentRejectCase);

  // Check that the HTML contains red styling indicator
  assert.match(html, /red|background-color: red|background.*red|rot/i);

  // Check that the HTML contains the different rejection reason
  assert.match(html, /Die Haftung für Treppenstürze ist ausgeschlossen/);

  // Check that the modified claim ID is present
  assert.match(html, /SCH-2026-00104/);

  // Check that the modified damage type is present
  assert.match(html, /Personenschaden/);
});
