import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to create a base claim
function createBaseClaim(incidentDate: string): Claim {
  return {
    claimId: "SCH-2026-99900",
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
        policyNumber: "GH-4711023",
        incidentDate: incidentDate,
        description: "Test claim for validation",
        claimantName: "Test Person",
      },
    },
  };
}

// T1-REQ-004 Criterion 1: Date without year (e.g., "1.11")
test("[T1-REQ-004] Gegeben Meldung mit Schadentag ohne Jahr, wenn verarbeitet, dann wird die Meldung nicht angelegt und erhält Fehlercode UNVOLLSTAENDIGE_MELDUNG", () => {
  const claim = createBaseClaim("1.11");
  const result = run(claim);

  // Meldung must not be saved
  assert(!result.stage1, "stage1 block must not be created for incomplete date");

  // Error must be present with correct code
  assert(result.error, "error block must be present");
  assert.equal(
    result.error.code,
    "UNVOLLSTAENDIGE_MELDUNG",
    "error code must be UNVOLLSTAENDIGE_MELDUNG"
  );

  // Should have trace entry with 'abgebrochen'
  assert(
    result.trace.some((t) => t.action === "abgebrochen"),
    "trace must contain abgebrochen action"
  );

  // CurrentStage should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage should remain 1");
});

// T1-REQ-004 Criterion 2: Date without day (e.g., "11.2026")
test("[T1-REQ-004] Gegeben Meldung mit Schadentag ohne Tag, wenn verarbeitet, dann wird die Meldung nicht angelegt und erhält Fehlercode UNVOLLSTAENDIGE_MELDUNG", () => {
  const claim = createBaseClaim("11.2026");
  const result = run(claim);

  // Meldung must not be saved
  assert(!result.stage1, "stage1 block must not be created for incomplete date");

  // Error must be present with correct code
  assert(result.error, "error block must be present");
  assert.equal(
    result.error.code,
    "UNVOLLSTAENDIGE_MELDUNG",
    "error code must be UNVOLLSTAENDIGE_MELDUNG"
  );

  // Should have trace entry with 'abgebrochen'
  assert(
    result.trace.some((t) => t.action === "abgebrochen"),
    "trace must contain abgebrochen action"
  );

  // CurrentStage should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage should remain 1");
});

// T1-REQ-004 Criterion 3: Missing incident date
test("[T1-REQ-004] Gegeben Meldung ohne Schadentag-Angabe, wenn verarbeitet, dann wird die Meldung nicht angelegt und erhält Fehlercode UNVOLLSTAENDIGE_MELDUNG", () => {
  const claim: Claim = {
    claimId: "SCH-2026-99901",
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
        policyNumber: "GH-4711023",
        // incidentDate is missing
        description: "Test claim without incident date",
        claimantName: "Test Person",
      },
    },
  };

  const result = run(claim);

  // Meldung must not be saved
  assert(!result.stage1, "stage1 block must not be created for missing date");

  // Error must be present with correct code
  assert(result.error, "error block must be present");
  assert.equal(
    result.error.code,
    "UNVOLLSTAENDIGE_MELDUNG",
    "error code must be UNVOLLSTAENDIGE_MELDUNG"
  );

  // Should have trace entry with 'abgebrochen'
  assert(
    result.trace.some((t) => t.action === "abgebrochen"),
    "trace must contain abgebrochen action"
  );

  // CurrentStage should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage should remain 1");
});

// T1-REQ-004 Criterion 4: Invalid date (non-existent day like 31.11)
test("[T1-REQ-004] Gegeben Meldung mit Tag, der nicht existiert (31.11.2026), wenn verarbeitet, dann wird die Meldung nicht angelegt und erhält Fehlercode UNVOLLSTAENDIGE_MELDUNG", () => {
  const claim = createBaseClaim("31.11.2026");
  const result = run(claim);

  // Meldung must not be saved
  assert(!result.stage1, "stage1 block must not be created for invalid date");

  // Error must be present with correct code
  assert(result.error, "error block must be present");
  assert.equal(
    result.error.code,
    "UNVOLLSTAENDIGE_MELDUNG",
    "error code must be UNVOLLSTAENDIGE_MELDUNG"
  );

  // Should have trace entry with 'abgebrochen'
  assert(
    result.trace.some((t) => t.action === "abgebrochen"),
    "trace must contain abgebrochen action"
  );

  // CurrentStage should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage should remain 1");
});

// T1-REQ-004 Criterion 4b: Another invalid date (31.2.2026)
test("[T1-REQ-004] Gegeben Meldung mit Tag, der nicht existiert (31.2.2026), wenn verarbeitet, dann wird die Meldung nicht angelegt und erhält Fehlercode UNVOLLSTAENDIGE_MELDUNG", () => {
  const claim = createBaseClaim("31.2.2026");
  const result = run(claim);

  // Meldung must not be saved
  assert(!result.stage1, "stage1 block must not be created for invalid date");

  // Error must be present with correct code
  assert(result.error, "error block must be present");
  assert.equal(
    result.error.code,
    "UNVOLLSTAENDIGE_MELDUNG",
    "error code must be UNVOLLSTAENDIGE_MELDUNG"
  );

  // Should have trace entry with 'abgebrochen'
  assert(
    result.trace.some((t) => t.action === "abgebrochen"),
    "trace must contain abgebrochen action"
  );

  // CurrentStage should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage should remain 1");
});

// T1-REQ-004 Criterion 5: Two-digit year format (should be accepted and interpreted as 2026)
test("[T1-REQ-004] Gegeben Meldung mit Schadentag im zweistelligen Jahresformat (01.11.26), wenn verarbeitet, dann wird die Meldung akzeptiert und das Jahr als 2026 interpretiert", () => {
  const claim = createBaseClaim("01.11.26");
  const result = run(claim);

  // Meldung must be saved with stage1 block
  assert(result.stage1, "stage1 block must be created");

  // Incident date must be interpreted as 2026
  assert.equal(
    result.stage1.incidentDate,
    "2026-11-01",
    "two-digit year 26 must be interpreted as 2026"
  );

  // Should advance to next stage
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // No error
  assert(!result.error, "no error block should be present");

  // Should have trace entry with 'erfasst'
  assert(
    result.trace.some((t) => t.action === "erfasst"),
    "trace must contain erfasst action"
  );
});

// T1-REQ-004 Criterion 5b: Another two-digit year test with different values
test("[T1-REQ-004] Gegeben Meldung mit Schadentag im zweistelligen Jahresformat mit verschiedenen Werten (25.12.25), wenn verarbeitet, dann wird die Meldung akzeptiert und das Jahr als 2025 interpretiert", () => {
  const claim = createBaseClaim("25.12.25");
  const result = run(claim);

  // Meldung must be saved with stage1 block
  assert(result.stage1, "stage1 block must be created");

  // Incident date must be interpreted as 2025
  assert.equal(
    result.stage1.incidentDate,
    "2025-12-25",
    "two-digit year 25 must be interpreted as 2025"
  );

  // Should advance to next stage
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // No error
  assert(!result.error, "no error block should be present");
});
