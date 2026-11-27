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

// T1-REQ-004 Criterion 1: Injury is captured for personal damage
test("[T1-REQ-004] Gegeben Meldung mit Personenschaden 'Besucher bricht sich den Arm', dann wird Verletzung 'Arm gebrochen' erfasst", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Besucher bricht sich den Arm",
        claimantName: "Anna Schmidt",
        damageType: "Personenschaden",
      },
    },
  });

  const result = run(input);

  // Verify that injury field is present and correctly captured
  assert(result.stage1, "stage1 block should exist");
  assert.equal(
    result.stage1.injury,
    "Arm gebrochen",
    "injury should be captured as 'Arm gebrochen'"
  );
});

// T1-REQ-004 Criterion 2: Injury field remains empty for property damage
test("[T1-REQ-004] Gegeben Meldung mit Sachschaden 'Dachziegel fällt auf Auto', dann bleibt Verletzungsfeld leer", async () => {
  const input = createInputClaim({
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
  });

  const result = run(input);

  // Verify that injury field is null/undefined for property damage
  assert(result.stage1, "stage1 block should exist");
  assert(
    result.stage1.injury === undefined || result.stage1.injury === null,
    "injury field should be empty (null or undefined) for Sachschaden"
  );
});

// T1-REQ-004 Criterion 3: Multiple injuries are captured correctly
test("[T1-REQ-004] Gegeben Meldung 'Hausbrand mit 3 Verletzten', dann wird '3 Verletzungen' erfasst", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "15.11.2026",
        description: "Hausbrand mit 3 Verletzten",
        claimantName: "Max Müller",
        damageType: "Personenschaden",
      },
    },
  });

  const result = run(input);

  // Verify that injury field captures the multiple injuries information
  assert(result.stage1, "stage1 block should exist");
  assert.equal(
    result.stage1.injury,
    "3 Verletzungen",
    "injury should be captured as '3 Verletzungen'"
  );
});

// T1-REQ-004 Criterion 1 (Alternative case): With modified incident - burn injury
test("[T1-REQ-004] Gegeben Meldung 'Besucher erleidet Brandwunden', dann wird Verletzung erfasst", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-25T14:30:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4712500",
        incidentDate: "23.11.2026",
        description: "Besucher erleidet Brandwunden beim Kontakt mit heißem Wasser",
        claimantName: "Robert Wagner",
        damageType: "Personenschaden",
      },
    },
  });

  const result = run(input);

  // Verify that injury field captures the burn injury
  assert(result.stage1, "stage1 block should exist");
  assert.equal(
    result.stage1.injury,
    "Brandwunden",
    "injury should be captured as 'Brandwunden'"
  );
});
