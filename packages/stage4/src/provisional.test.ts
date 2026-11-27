import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "./index.js";

test("[T4-REQ-006] Gegeben vorläufige Bewertung mit Betrag 1.500 €, dann mit Fehlercode RUECKGABE_BEWERTUNG zurückgeben", () => {
  // Load standard fixture and modify to have provisional assessment
  const fixturePath = new URL(
    "../../../fixtures/3-4/standardfall.json",
    import.meta.url
  );
  const provisionalClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Ensure the input conditions match the criterion
  provisionalClaim.stage3.provisional = true;
  provisionalClaim.stage3.assessedAmount = 1500;
  provisionalClaim.stage3.calculation = "2.000,00 € KVA − 500,00 € SB = 1.500,00 €";

  // Verify conditions before running
  assert.equal(
    provisionalClaim.stage3.provisional,
    true,
    "Assessment should be marked as provisional"
  );
  assert.equal(
    provisionalClaim.stage3.assessedAmount,
    1500,
    "Amount should be 1500"
  );

  // Run the regulation
  const result = run(provisionalClaim);

  // Check that stage4 is NOT created (not paid, not rejected, but returned)
  assert.ok(
    !result.stage4 || !result.stage4.settlementDecision,
    "stage4 should not have a settlement decision since assessment is provisional"
  );

  // The critical check: system should return an error with the correct code
  assert.ok(result.error, "Should have an error");
  assert.equal(
    result.error.code,
    "RUECKGABE_BEWERTUNG",
    "Error code should be 'RUECKGABE_BEWERTUNG'"
  );
  assert.equal(
    result.error.stage,
    4,
    "Error should be from stage 4"
  );

  // Check that trace entry was added with "abgebrochen" action
  assert.ok(result.trace.length > 0, "Trace should have entries");
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(
    lastEntry.stage,
    4,
    "Last trace entry should be from stage 4"
  );
  assert.equal(
    lastEntry.action,
    "abgebrochen",
    "Last trace action should be 'abgebrochen' (aborted)"
  );
});

test("[T4-REQ-006] Mit anderem Betrag auch bei vorläufiger Bewertung zurückgeben", () => {
  // Load standard fixture and modify with different amount
  const fixturePath = new URL(
    "../../../fixtures/3-4/standardfall.json",
    import.meta.url
  );
  const modifiedClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Modify to have provisional assessment and different amount
  modifiedClaim.stage3.provisional = true;
  modifiedClaim.stage3.assessedAmount = 3200;
  modifiedClaim.stage3.calculation = "3.450,00 € KVA − 250,00 € SB = 3.200,00 €";
  modifiedClaim.claimId = "SCH-2026-00301";

  // Verify conditions
  assert.equal(modifiedClaim.stage3.provisional, true);
  assert.equal(modifiedClaim.stage3.assessedAmount, 3200);

  // Run the regulation
  const result = run(modifiedClaim);

  // Check error is returned with correct code
  assert.ok(result.error, "Should have an error");
  assert.equal(
    result.error.code,
    "RUECKGABE_BEWERTUNG",
    "Error code should be 'RUECKGABE_BEWERTUNG' regardless of amount"
  );

  // Check that stage4 settlement decision is not made
  assert.ok(
    !result.stage4 || !result.stage4.settlementDecision,
    "Should not create settlement decision when assessment is provisional"
  );

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.action, "abgebrochen");
  assert.equal(lastEntry.stage, 4);
});
