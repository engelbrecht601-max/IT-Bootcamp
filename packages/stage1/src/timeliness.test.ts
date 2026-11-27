import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

/**
 * Helper to create a minimal input claim with report data
 */
function createInputClaim(overrides: Partial<Claim> = {}): Claim {
  return {
    claimId: "SCH-2026-00002",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-27T10:00:00Z",
      currentStage: 1,
    },
    trace: [],
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Wasserschaden im Keller",
        claimantName: "Max Mustermann",
        damageType: "Sachschaden",
      },
    },
    ...overrides,
  };
}

// T1-REQ-002 Criterion 1: Report received more than 6 months after incident date marks as late
test("[T1-REQ-002] Gegeben Wasserschaden vom 31.8.2026 und Meldung vom 1.3.2027, dann wird late auf true gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2027-03-01T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "31.8.2026",
        description: "Wasserschaden im Keller nach Rohbruch",
        claimantName: "Max Mustermann",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that late field is set to true (more than 6 months after incident)
  assert.equal(
    result.stage1.late,
    true,
    "late should be true when report is more than 6 months after incident date (31.8.2026 → 1.3.2027)"
  );
});

// T1-REQ-002 Criterion 2: Report received exactly 6 months or within 6 months marks as not late
test("[T1-REQ-002] Gegeben Wasserschaden vom 31.8.2026 und Meldung vom 28.2.2027, dann wird late auf false gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2027-02-28T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "31.8.2026",
        description: "Wasserschaden im Keller nach Rohbruch",
        claimantName: "Max Mustermann",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that late field is set to false (exactly 6 months after incident)
  assert.equal(
    result.stage1.late,
    false,
    "late should be false when report is received exactly 6 months after incident date (31.8.2026 → 28.2.2027)"
  );
});

// T1-REQ-002 Criterion 3: Report received less than 6 months after incident date marks as not late
test("[T1-REQ-002] Gegeben Meldung vor 6 Monaten nach Schadentag, dann wird late auf false gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-12-15T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711555",
        incidentDate: "15.10.2026",
        description: "Dachziegel nach Sturm",
        claimantName: "Anna Schmidt",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that late field is set to false (only 2 months after incident)
  assert.equal(
    result.stage1.late,
    false,
    "late should be false when report is received less than 6 months after incident date (15.10.2026 → 15.12.2026)"
  );
});
