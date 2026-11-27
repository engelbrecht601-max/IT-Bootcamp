import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

/**
 * Helper to create a minimal input claim with report data
 */
function createInputClaim(overrides: Partial<Claim> = {}): Claim {
  return {
    claimId: "SCH-2026-00001",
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
        description: "Dachziegel fällt auf Auto",
        claimantName: "Jonas Albers",
        damageType: "Sachschaden",
      },
    },
    ...overrides,
  };
}

test("[T1-REQ-001] All five essential data are stored in stage1 block", async () => {
  const input = createInputClaim();
  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check all five essential data points
  assert.equal(
    result.stage1.policyNumber,
    "GH-4711023",
    "policyNumber should be normalized"
  );
  assert.equal(
    result.stage1.incidentDate,
    "2026-11-01",
    "incidentDate should be in ISO format"
  );
  assert.equal(
    result.stage1.description,
    "Dachziegel fällt auf Auto",
    "description should be preserved"
  );
  assert.equal(
    result.stage1.claimant?.name,
    "Jonas Albers",
    "claimant name should be captured"
  );
  assert.equal(
    result.stage1.damageType,
    "Sachschaden",
    "damageType should be preserved"
  );
});

test("[T1-REQ-001] Raw data normalization - policy number format", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "15.11.2026",
        description: "Test damage",
        claimantName: "Max Müller",
        damageType: "Personenschaden",
      },
    },
  });

  const result = run(input);

  // Test that different policy number is normalized correctly
  assert.equal(
    result.stage1?.policyNumber,
    "GH-4712390",
    "policyNumber with uppercase prefix should be normalized"
  );
});

test("[T1-REQ-001] Raw data normalization - incident date format", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711587",
        incidentDate: "15.1.2026",
        description: "Another damage",
        claimantName: "Julia Schmidt",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Test that date with single digit month and day is normalized to ISO date
  assert.equal(
    result.stage1?.incidentDate,
    "2026-01-15",
    "incidentDate should be normalized to ISO format YYYY-MM-DD"
  );
});

test("[T1-REQ-001] Raw data normalization - damage type preserved", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "27.11.2026",
        description: "Loss of earnings claim",
        claimantName: "Anna Weber",
        damageType: "Vermögensschaden",
      },
    },
  });

  const result = run(input);

  // Test that different damage type is preserved as-is
  assert.equal(
    result.stage1?.damageType,
    "Vermögensschaden",
    "damageType should be preserved exactly as provided"
  );
});

test("[T1-REQ-001] Trace entry is added for completed processing", async () => {
  const input = createInputClaim();
  const result = run(input);

  // Check that exactly one new trace entry was added
  assert.equal(
    result.trace.length,
    1,
    "exactly one trace entry should be added"
  );

  const traceEntry = result.trace[0];
  assert.equal(traceEntry.stage, 1, "trace stage should be 1");
  assert.equal(traceEntry.action, "erfasst", "trace action should be 'erfasst'");
  assert(traceEntry.at, "trace entry should have timestamp");
});

test("[T1-REQ-001] currentStage is updated for next stage", async () => {
  const input = createInputClaim();
  const result = run(input);

  assert.equal(
    result.meta.currentStage,
    2,
    "currentStage should be updated to 2 (next stage)"
  );
});

test("[T1-REQ-001] completedAt is set in stage1 block", async () => {
  const input = createInputClaim();
  const result = run(input);

  assert(
    result.stage1?.completedAt,
    "stage1 block should have completedAt timestamp"
  );
  // Verify it's a valid ISO datetime
  assert(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(result.stage1.completedAt as string),
    "completedAt should be a valid ISO datetime"
  );
});

test("[T1-REQ-001] reportedAt is set from report.receivedAt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-25T14:30:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "20.11.2026",
        description: "Damage from letter",
        claimantName: "Robert Fischer",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  assert.equal(
    result.stage1?.reportedAt,
    "2026-11-25T14:30:00Z",
    "reportedAt should match report.receivedAt"
  );
});

test("[T1-REQ-001] When no damageType provided, stage1 must have damageType determined from context", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Dachziegel fällt auf Auto",
        claimantName: "Jonas Albers",
      },
    },
  });

  // Remove damageType from answers to simulate missing field (criterion 3 example scenario)
  delete input.report?.answers.damageType;

  const result = run(input);

  // T1-REQ-001 criterion 3: "Der Vorgang wird nicht ohne Schadensart gespeichert"
  // The process must have damageType set, determined from description and context
  assert(
    result.stage1?.damageType !== undefined && result.stage1?.damageType !== null,
    "stage1 must have damageType set (not undefined/null) - process cannot be saved without damageType"
  );

  // Based on criterion 3 example: "Dachziegel fällt auf Auto" should result in "Sachschaden"
  assert.equal(
    result.stage1?.damageType,
    "Sachschaden",
    "For description 'Dachziegel fällt auf Auto', damageType should be inferred as 'Sachschaden'"
  );
});

