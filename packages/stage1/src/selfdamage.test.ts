import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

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

/**
 * Helper to load a fixture and extract the input (before stage1)
 */
function loadFixtureInput(fixtureFile: string): Claim {
  const fixturePath = join(__dirname, "../../../fixtures/1-2", fixtureFile);
  const fixture = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Remove stage1 to simulate input state
  const { stage1, ...input } = fixture;
  return input;
}

// T1-REQ-003 Criterion 1: Property manager as claimant marks as potential self-damage
test("[T1-REQ-003] Gegeben Hausverwaltung als Anspruchsteller, dann wird potentialSelfDamage auf true gesetzt", async () => {
  // Load the ablehnungskandidat fixture which has property manager as claimant
  const input = loadFixtureInput("ablehnungskandidat.json");

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that potentialSelfDamage is set to true
  assert.equal(
    result.stage1.potentialSelfDamage,
    true,
    "potentialSelfDamage should be true when claimant is the registered property manager (Hausverwaltung Kramer & Söhne GbR)"
  );

  // Verify the exact policy and claimant from the fixture
  assert.equal(
    result.stage1.policyNumber,
    "GH-4712390",
    "policyNumber should be GH-4712390"
  );

  assert.equal(
    result.stage1.claimant.name,
    "Hausverwaltung Kramer & Söhne GbR",
    "claimant name should match the property manager"
  );
});

// T1-REQ-003 Criterion 2: Policyholder as claimant marks as potential self-damage
// Using a modified version: same policy but different details (amount, incident date)
test("[T1-REQ-003] Gegeben Versicherungsnehmer als Anspruchsteller, dann wird potentialSelfDamage auf true gesetzt", async () => {
  const input = createInputClaim({
    report: {
      receivedAt: "2026-11-15T14:30:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "14.11.2026",
        description: "Wasserschaden in der Einliegerwohnung durch Rohbruch",
        claimantName: "Heinrich Kramer",
        claimantContact: "heinrich.kramer@example.org",
        damageType: "Sachschaden",
        claimedAmount: "5.600 €",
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

  // Verify the exact policy and claimant
  assert.equal(
    result.stage1.policyNumber,
    "GH-4712390",
    "policyNumber should be GH-4712390"
  );

  assert.equal(
    result.stage1.claimant.name,
    "Heinrich Kramer",
    "claimant name should be the policyholder"
  );
});

// T1-REQ-003 Criterion 3: Third party as claimant does NOT mark as potential self-damage
// Using standardfall fixture (claimant is Jonas Albers, not in records for GH-4712390)
test("[T1-REQ-003] Gegeben Dritter als Anspruchsteller, dann wird potentialSelfDamage auf false gesetzt", async () => {
  // Load standardfall fixture as base and modify to use GH-4712390 to test with the same policy
  const input = loadFixtureInput("standardfall.json");

  // Modify to ensure it's not matching policyholder or property manager of GH-4712390
  if (input.report) {
    input.report.answers.policyNumber = "GH-4712390";
    input.report.answers.claimantName = "Jonas Albers";  // This person is not the policyholder of GH-4712390
  }

  const result = run(input);

  // Check that stage1 block exists
  assert(result.stage1, "stage1 block should exist");

  // Check that potentialSelfDamage is set to false
  assert.equal(
    result.stage1.potentialSelfDamage,
    false,
    "potentialSelfDamage should be false when claimant is a third party (not policyholder or property manager)"
  );

  // Verify the exact policy and claimant
  assert.equal(
    result.stage1.policyNumber,
    "GH-4712390",
    "policyNumber should be GH-4712390"
  );

  assert.equal(
    result.stage1.claimant.name,
    "Jonas Albers",
    "claimant name should be the third party"
  );
});
