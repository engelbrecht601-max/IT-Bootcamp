import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load standard fixtures
import standardfallInput from "../../../fixtures/3-4/standardfall.json" assert { type: "json" };

test("[T4-REQ-001] Gegeben gedeckter Fall, stage4-Block mit Zahlung und payoutAmount", () => {
  const claim = structuredClone(standardfallInput) as unknown as Claim;

  // Modify the assessed amount to verify the payout follows the amount, not the fixture value
  if (claim.stage3) {
    claim.stage3.assessedAmount = 1500.0;
    claim.stage3.calculation = "2.340,00 € KVA − 840,00 € SB = 1.500,00 €";
  }

  // Verify input conditions
  assert.equal(claim.stage2?.coverageDecision, "gedeckt", "Case must have coverage 'gedeckt'");
  assert.equal(claim.stage3?.provisional, false, "Case must have non-provisional assessment");
  assert.equal(claim.stage3?.assessedAmount, 1500.0, "Case must have assessed amount");
  assert.ok(claim.stage1?.claimant?.name, "Case must have claimant name");
  assert.ok(claim.stage1?.claimant?.contact, "Case must have claimant contact");

  const result = run(claim);

  // Check stage4 block was created with correct values
  assert.ok(result.stage4, "stage4 block must exist");
  assert.equal(result.stage4.settlementDecision, "Zahlung", "settlementDecision must be 'Zahlung'");
  assert.equal(result.stage4.payoutAmount, 1500.0, "payoutAmount must equal assessed amount");
  assert.ok(result.stage4.completedAt, "stage4 must have completedAt timestamp");
});

test("[T4-REQ-001] Wenn Vorgang abgeschlossen, Trace-Eintrag mit stage 4, reguliert und Notiz", () => {
  const claim = structuredClone(standardfallInput) as unknown as Claim;
  const traceCountBefore = claim.trace.length;

  const result = run(claim);

  // Check that exactly one trace entry was added
  assert.equal(result.trace.length, traceCountBefore + 1, "Exactly one trace entry must be added");

  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Trace entry must have stage 4");
  assert.equal(lastEntry.action, "reguliert", "Trace entry action must be 'reguliert'");
  assert.ok(lastEntry.at, "Trace entry must have 'at' timestamp");

  // Validate timestamp is valid ISO 8601 datetime
  const timestamp = new Date(lastEntry.at);
  assert.ok(!isNaN(timestamp.getTime()), "Trace entry timestamp must be valid ISO 8601 datetime");

  // Check for note as specified in criterion 2
  assert.ok(lastEntry.note, "Trace entry must have a note");
  assert.ok(typeof lastEntry.note === "string" && lastEntry.note.length > 0, "Note must be a non-empty string");
});
