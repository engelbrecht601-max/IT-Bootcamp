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

test("[T4-REQ-002] Gegeben unter Vorbehalt mit abgeschlossener Bewertung und Betrag, dann zur Zahlung freigeben", () => {
  // Load edge case fixture (Grenzfall) which has "unter Vorbehalt" coverage
  const fixturePath = new URL(
    "../../../fixtures/3-4/grenzfall.json",
    import.meta.url
  );
  const grenzfallClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Ensure the input conditions match the criterion
  assert.equal(
    grenzfallClaim.stage2.coverageDecision,
    "unter Vorbehalt",
    "Coverage should be 'unter Vorbehalt'"
  );
  assert.equal(
    grenzfallClaim.stage3.provisional,
    false,
    "Assessment should not be provisional"
  );
  assert.equal(
    grenzfallClaim.stage3.assessedAmount,
    1250,
    "Amount should be 1250"
  );

  // Run the regulation
  const result = run(grenzfallClaim);

  // Check that stage4 is set correctly
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "Settlement decision should be 'Zahlung' (payment) for conditional coverage"
  );
  assert.equal(
    result.stage4.payoutAmount,
    1250,
    "Payout amount should be 1250"
  );

  // Check that a trace entry was added
  assert.ok(result.trace.length > 0, "Trace should have entries");
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Last trace entry should be from stage 4");
  assert.equal(lastEntry.action, "reguliert", "Last trace action should be 'reguliert'");

  // Check that there's no error
  assert.ok(!result.error, "There should be no error for 'unter Vorbehalt' coverage");

  // Check that payee is documented (from claimant contact)
  assert.ok(
    result.stage4.payee,
    "Payee should be documented in stage4"
  );
  assert.ok(
    (result.stage4.payee as string).includes("Kanzlei Vogt"),
    "Payee should contain 'Kanzlei Vogt'"
  );
});

test("[T4-REQ-002] Mit anderem Betrag unter Vorbehalt auch zur Zahlung freigeben", () => {
  // Load edge case fixture and modify it
  const fixturePath = new URL(
    "../../../fixtures/3-4/grenzfall.json",
    import.meta.url
  );
  const modifiedClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Modify the amount to test with a different value
  modifiedClaim.stage3.assessedAmount = 800;
  modifiedClaim.stage3.calculation = "1.050,00 € Schmerzensgeld × 50 % − 250,00 € SB = 800,00 €";

  // Verify conditions
  assert.equal(modifiedClaim.stage2.coverageDecision, "unter Vorbehalt");
  assert.equal(modifiedClaim.stage3.provisional, false);

  // Run the regulation
  const result = run(modifiedClaim);

  // Check settlement decision
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "Should be released for payment even with different amount"
  );
  assert.equal(result.stage4.payoutAmount, 800);

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.action, "reguliert");
});

test("[T4-REQ-003] Gegeben nicht gedeckte Deckung mit Betrag 0, dann Ablehnung schreiben", () => {
  // Load rejection candidate fixture (Ablehnungskandidat)
  const fixturePath = new URL(
    "../../../fixtures/3-4/ablehnungskandidat.json",
    import.meta.url
  );
  const rejectionClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Ensure the input conditions match the criterion
  assert.equal(
    rejectionClaim.stage2.coverageDecision,
    "nicht gedeckt",
    "Coverage should be 'nicht gedeckt'"
  );
  assert.equal(
    rejectionClaim.stage3.provisional,
    false,
    "Assessment should not be provisional"
  );
  assert.equal(
    rejectionClaim.stage3.assessedAmount,
    0,
    "Amount should be 0"
  );
  assert.equal(
    rejectionClaim.claimId,
    "SCH-2026-00103",
    "Claim ID should be SCH-2026-00103"
  );
  assert.equal(
    rejectionClaim.stage2.reasoning,
    "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
    "Reasoning should match the exact criterion text"
  );

  // Run the regulation
  const result = run(rejectionClaim);

  // Check that stage4 is set correctly
  assert.ok(result.stage4, "stage4 block should be present for rejection");
  assert.equal(
    result.stage4.settlementDecision,
    "Ablehnung",
    "Settlement decision should be 'Ablehnung' (rejection)"
  );

  // Check that a trace entry was added
  assert.ok(result.trace.length > 0, "Trace should have entries");
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Last trace entry should be from stage 4");
  assert.equal(lastEntry.action, "reguliert", "Last trace action should be 'reguliert'");

  // Check that there's no error (rejection is a valid conclusion, not an error)
  assert.ok(!result.error, "There should be no error for a rejection decision");

  // Check that the rejection reason is included (must contain the reasoning in understandable language)
  assert.ok(
    result.stage4.rejectionReason,
    "Should include rejectionReason field with explanation"
  );
  assert.equal(
    result.stage4.rejectionReason,
    rejectionClaim.stage2.reasoning,
    "Rejection reason should exactly match the original reasoning from coverage check"
  );
});

test("[T4-REQ-003] Mit verschiedenem Schaden auch Ablehnung schreiben", () => {
  // Load rejection candidate fixture and modify it
  const fixturePath = new URL(
    "../../../fixtures/3-4/ablehnungskandidat.json",
    import.meta.url
  );
  const modifiedClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Modify to simulate a different claim scenario with different reasoning
  modifiedClaim.claimId = "SCH-2026-00104";
  const differentReasoning = "Vollkasko fällt unter die Wohngebäudeversicherung, nicht die Gebäudehaftpflicht.";
  modifiedClaim.stage2.reasoning = differentReasoning;

  // Verify conditions
  assert.equal(modifiedClaim.stage2.coverageDecision, "nicht gedeckt");
  assert.equal(modifiedClaim.stage3.assessedAmount, 0);
  assert.equal(modifiedClaim.stage3.provisional, false);

  // Run the regulation
  const result = run(modifiedClaim);

  // Check settlement decision
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(
    result.stage4.settlementDecision,
    "Ablehnung",
    "Should be rejected for any non-covered case"
  );

  // Check that rejection reason reflects the specific reasoning from this claim
  assert.ok(
    result.stage4.rejectionReason,
    "Should include rejectionReason field"
  );
  assert.equal(
    result.stage4.rejectionReason,
    differentReasoning,
    "Rejection reason should exactly match the modified reasoning from stage2"
  );

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.action, "reguliert");
});
