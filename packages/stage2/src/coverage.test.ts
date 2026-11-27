import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixture data
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const fixtureDir = join(__dirname, "../../../fixtures/1-2");
const standardfallRaw = readFileSync(join(fixtureDir, "standardfall.json"), "utf8");
const standardfall = JSON.parse(standardfallRaw) as Claim;

test("[T2-REQ-001] Gegeben Vertrag GH-4711023 mit Schadentag 2026-11-01, dann gedeckt mit Selbstbehalt 250 EUR", () => {
  const claim = standardfall;
  const result = run(claim);

  // Check coverage decision
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for valid claim on covered contract"
  );

  // Check deductible
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be 250 EUR from contract master data"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2 with action 'geprüft'");

  // Should not have error
  assert(!result.error, "Should not have error for valid covered claim");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3 after coverage check");
});

test("[T2-REQ-001] Gegeben abgelaufener Vertrag GH-4700001, dann nicht gedeckt", () => {
  // Create modified claim with expired contract
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00104",
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4700001",
      incidentDate: "2023-12-15", // Date within contract period but contract is expired as of today
    },
  };

  const result = run(modifiedClaim);

  // For an expired contract, should not be covered
  assert(
    result.stage2?.coverageDecision !== "gedeckt",
    "Coverage decision should not be 'gedeckt' for expired contract"
  );

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2), "Should have trace entry for stage 2");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3 after coverage check");
});
