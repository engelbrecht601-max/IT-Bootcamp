import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "./index.js";

test("[T4-REQ-001] Gegeben abgeschlossene Bewertung gedeckt mit Betrag, dann zur Zahlung freigeben", () => {
  // Load standard fixture
  const fixturePath = new URL(
    "../../../fixtures/3-4/standardfall.json",
    import.meta.url
  );
  const standardClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Ensure the input conditions match the criterion
  assert.equal(standardClaim.stage2.coverageDecision, "gedeckt", "Coverage should be 'gedeckt'");
  assert.equal(standardClaim.stage3.provisional, false, "Assessment should not be provisional");
  assert.equal(standardClaim.stage3.assessedAmount, 2090, "Amount should be 2090");

  // Run the regulation
  const result = run(standardClaim);

  // Check that stage4 is set correctly
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "Settlement decision should be 'Zahlung' (payment)"
  );
  assert.equal(
    result.stage4.payoutAmount,
    2090,
    "Payout amount should be 2090"
  );

  // Check that a trace entry was added
  assert.ok(result.trace.length > 0, "Trace should have entries");
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Last trace entry should be from stage 4");
  assert.equal(lastEntry.action, "reguliert", "Last trace action should be 'reguliert'");

  // Check that there's no error
  assert.ok(!result.error, "There should be no error");
});

test("[T4-REQ-001] Mit anderem Betrag auch zur Zahlung freigeben", () => {
  // Load standard fixture and modify it
  const fixturePath = new URL(
    "../../../fixtures/3-4/standardfall.json",
    import.meta.url
  );
  const modifiedClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Modify the amount to test with a different value
  modifiedClaim.stage3.assessedAmount = 1500;
  modifiedClaim.stage3.calculation = "2.000,00 € KVA − 500,00 € SB = 1.500,00 €";

  // Verify conditions
  assert.equal(modifiedClaim.stage2.coverageDecision, "gedeckt");
  assert.equal(modifiedClaim.stage3.provisional, false);

  // Run the regulation
  const result = run(modifiedClaim);

  // Check settlement decision
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(result.stage4.settlementDecision, "Zahlung");
  assert.equal(result.stage4.payoutAmount, 1500);

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.action, "reguliert");
});
