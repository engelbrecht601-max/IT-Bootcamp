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

// T1-REQ-001 Criterion 1: All five essential data points are stored in stage1 block
test("[T1-REQ-001] Gegeben Meldung mit fünf Daten, dann werden alle im stage1-Block gespeichert", async () => {
  const input = createInputClaim();
  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check all five essential data points as per criterion 1:
  // 1. Versicherungsscheinnummer (policyNumber)
  assert.equal(
    result.stage1.policyNumber,
    "GH-4711023",
    "policyNumber should be stored and normalized"
  );

  // 2. Schadentag (incidentDate)
  assert.equal(
    result.stage1.incidentDate,
    "2026-11-01",
    "incidentDate should be stored in ISO format"
  );

  // 3. Beschreibung (description)
  assert.equal(
    result.stage1.description,
    "Dachziegel fällt auf Auto",
    "description should be stored as provided"
  );

  // 4. Name (claimantName)
  assert.equal(
    result.stage1.claimant?.name,
    "Jonas Albers",
    "claimantName should be stored"
  );

  // 5. Schadensart (damageType)
  assert.equal(
    result.stage1.damageType,
    "Sachschaden",
    "damageType should be stored"
  );
});

// T1-REQ-001 Criterion 2: Raw data are normalized
// Tests with modified fixture data showing different values for policy number, date, and damage type
test("[T1-REQ-001] Gegeben rohe Daten mit Abstände und Datumsformat, dann werden normalisiert", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-25T14:30:00Z",
      channel: "Brief",
      answers: {
        // Raw policy number with space and lowercase
        policyNumber: "gh 4711587",
        // Raw date in German format with single digits
        incidentDate: "5.3.2026",
        // Raw description
        description: "Besucher stürzt auf Treppe",
        // Raw claimant name - different from fixture
        claimantName: "Max Mustermann",
        // Raw damage type - different from fixture
        damageType: "Personenschaden",
      },
    },
  });

  const result = run(input);

  // Check that raw data are normalized:
  // Policy number: "gh 4711587" → "GH-4711587" (uppercase, proper format)
  assert.equal(
    result.stage1?.policyNumber,
    "GH-4711587",
    "policyNumber should normalize 'gh 4711587' to 'GH-4711587'"
  );

  // Incident date: "5.3.2026" → "2026-03-05" (ISO format with zero-padding)
  assert.equal(
    result.stage1?.incidentDate,
    "2026-03-05",
    "incidentDate should normalize German format to ISO YYYY-MM-DD"
  );

  // Damage type should be preserved as-is
  assert.equal(
    result.stage1?.damageType,
    "Personenschaden",
    "damageType should be preserved exactly as provided"
  );
});

// T1-REQ-001 Criterion 3: Damage type inference when missing but description is clear,
// or no damage type stored when description is vague
test("[T1-REQ-001] Gegeben fehlende Schadensart mit klarem Hergang, dann wird die Schadensart bestimmt; bei vagem Hergang nicht", async () => {
  // Test 3a: Clear description without damageType → should infer Personenschaden
  const inputClear = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        // Clear description indicating personal injury - should infer Personenschaden
        description: "Besucher bricht sich den Arm",
        claimantName: "Anna Schmidt",
        // No damageType provided
      },
    },
  });

  // Remove damageType if it exists
  if (inputClear.report?.answers) {
    delete inputClear.report.answers.damageType;
  }

  const resultClear = run(inputClear);

  // Should have damageType inferred as Personenschaden from clear description
  assert.equal(
    resultClear.stage1?.damageType,
    "Personenschaden",
    "For clear description 'Besucher bricht sich den Arm', should infer Personenschaden"
  );

  // Test 3b: Vague description without damageType → should NOT store damageType
  const inputVague = createInputClaim({
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        // Vague description with no recognizable incident pattern
        description: "asdf qwer",
        claimantName: "Robert Test",
        // No damageType provided
      },
    },
  });

  // Remove damageType if it exists
  if (inputVague.report?.answers) {
    delete inputVague.report.answers.damageType;
  }

  const resultVague = run(inputVague);

  // For vague descriptions, damageType should NOT be stored
  assert(
    resultVague.stage1?.damageType === undefined || resultVague.stage1?.damageType === null,
    "For vague description 'asdf qwer' without clear incident, damageType should not be stored"
  );
});

