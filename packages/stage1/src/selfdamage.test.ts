import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

/**
 * Helper to create a minimal input claim with report data
 */
function createInputClaim(overrides: Partial<Claim> = {}): Claim {
  return {
    claimId: "SCH-2026-00003",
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
        policyNumber: "GH-4712390",
        incidentDate: "27.11.2026",
        description: "Dachschaden nach Sturm",
        claimantName: "Max Müller",
        damageType: "Sachschaden",
      },
    },
    ...overrides,
  };
}

// T1-REQ-003 Criterion 1: Property manager as claimant marks as potential self-damage
test("[T1-REQ-003] Gegeben Hausverwaltung als Anspruchsteller, dann wird potentialSelfDamage auf true gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "27.11.2026",
        description: "Dachschaden nach Sturm am Mehrfamilienhaus",
        claimantName: "Hausverwaltung Kramer & Söhne GbR",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that potentialSelfDamage is set to true
  assert.equal(
    result.stage1.potentialSelfDamage,
    true,
    "potentialSelfDamage should be true when claimant is the registered property manager (Hausverwaltung Kramer & Söhne GbR)"
  );

  // Check that a trace entry with self-damage note exists
  assert(
    result.trace.length > 0,
    "trace should contain at least one entry"
  );
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(
    lastTrace.stage,
    1,
    "trace entry should be for stage 1"
  );
  assert(
    lastTrace.note && lastTrace.note.includes("Eigenschaden"),
    "trace entry should contain a note about potential self-damage (Eigenschaden)"
  );
});

// T1-REQ-003 Criterion 2: Policyholder as claimant marks as potential self-damage
test("[T1-REQ-003] Gegeben Versicherungsnehmer als Anspruchsteller, dann wird potentialSelfDamage auf true gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "26.11.2026",
        description: "Wasserschaden in Eigenschaft als Hauseigentümer",
        claimantName: "Heinrich Kramer",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that potentialSelfDamage is set to true
  assert.equal(
    result.stage1.potentialSelfDamage,
    true,
    "potentialSelfDamage should be true when claimant is the policyholder (Heinrich Kramer)"
  );

  // Check that a trace entry with self-damage note exists
  assert(
    result.trace.length > 0,
    "trace should contain at least one entry"
  );
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(
    lastTrace.stage,
    1,
    "trace entry should be for stage 1"
  );
  assert(
    lastTrace.note && lastTrace.note.includes("Eigenschaden"),
    "trace entry should contain a note about potential self-damage (Eigenschaden)"
  );
});

// T1-REQ-003 Criterion 3: Third party as claimant does NOT mark as potential self-damage
test("[T1-REQ-003] Gegeben Nachbar als Anspruchsteller, dann wird potentialSelfDamage auf false gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "25.11.2026",
        description: "Dachziegel fällt auf Nachbargrundstück",
        claimantName: "Max Müller",
        damageType: "Sachschaden",
      },
    },
  });

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that potentialSelfDamage is set to false
  assert.equal(
    result.stage1.potentialSelfDamage,
    false,
    "potentialSelfDamage should be false when claimant is a third party (Max Müller, neighbor, not in records)"
  );

  // Check that trace does not contain self-damage note
  assert(
    result.trace.length > 0,
    "trace should contain at least one entry"
  );
  const lastTrace = result.trace[result.trace.length - 1];
  assert(
    !lastTrace.note || !lastTrace.note.includes("Eigenschaden"),
    "trace entry should not contain a note about Eigenschaden when potentialSelfDamage is false"
  );
});
