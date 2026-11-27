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

test("[T4-REQ-004] Gegeben Betrag ≤ 10.000 €, dann direkt reguliert zur Zahlung", () => {
  // Load standard fixture and modify to test the threshold
  const fixturePath = new URL(
    "../../../fixtures/3-4/standardfall.json",
    import.meta.url
  );
  const claimAtThreshold = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Set amount to 10,000 € (at the threshold)
  claimAtThreshold.stage3.assessedAmount = 10000;
  claimAtThreshold.stage3.calculation = "10.250,00 € KVA − 250,00 € SB = 10.000,00 €";
  claimAtThreshold.claimId = "SCH-2026-00201";

  // Verify the conditions
  assert.equal(claimAtThreshold.stage2.coverageDecision, "gedeckt");
  assert.equal(claimAtThreshold.stage3.provisional, false);
  assert.equal(claimAtThreshold.stage3.assessedAmount, 10000);

  // Run the regulation
  const result = run(claimAtThreshold);

  // Check that stage4 is set for direct payment
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "Settlement decision should be 'Zahlung' (direct payment) for amount ≤ 10.000 €"
  );
  assert.equal(
    result.stage4.payoutAmount,
    10000,
    "Payout amount should be 10000"
  );

  // Check that there's no error
  assert.ok(!result.error, "There should be no error for amounts at the threshold");

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.action, "reguliert");
});

test("[T4-REQ-004] Gegeben Betrag > 10.000 €, dann in Freigabe bis zur Kollegin", () => {
  // Load standard fixture and modify for the amount-over-threshold case
  const fixturePath = new URL(
    "../../../fixtures/3-4/standardfall.json",
    import.meta.url
  );
  const claimOverThreshold = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Set amount to 12,500 € (over the threshold)
  claimOverThreshold.stage3.assessedAmount = 12500;
  claimOverThreshold.stage3.calculation = "12.750,00 € KVA − 250,00 € SB = 12.500,00 €";
  claimOverThreshold.claimId = "SCH-2026-00202";

  // Verify the conditions
  assert.equal(claimOverThreshold.stage2.coverageDecision, "gedeckt");
  assert.equal(claimOverThreshold.stage3.provisional, false);
  assert.equal(claimOverThreshold.stage3.assessedAmount, 12500);

  // Run the regulation
  const result = run(claimOverThreshold);

  // Check that stage4 is set but pending approval
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(
    result.stage4.settlementDecision,
    "in Freigabe",
    "Settlement decision should be 'in Freigabe' (pending release) for amount > 10.000 €"
  );

  // The payout amount should NOT be directly set when pending approval
  // or should be conditional - check that it's not marked as "Zahlung"
  assert.notEqual(
    result.stage4.settlementDecision,
    "Zahlung",
    "Should NOT be directly paid when amount exceeds 10.000 €"
  );

  // Check that there's no error
  assert.ok(!result.error, "There should be no error; this is a valid settlement state");

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.action, "reguliert");
});

test("[T4-REQ-005] Gegeben Betrag 0€ und Ablehnung, dann Ablehnungsschreiben erstellen", () => {
  // Load rejection candidate fixture (Ablehnungskandidat)
  const fixturePath = new URL(
    "../../../fixtures/3-4/ablehnungskandidat.json",
    import.meta.url
  );
  const rejectionClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Ensure the input conditions match the criterion
  assert.equal(
    rejectionClaim.stage3.assessedAmount,
    0,
    "Amount should be 0"
  );
  assert.equal(
    rejectionClaim.stage2.coverageDecision,
    "nicht gedeckt",
    "Coverage should be 'nicht gedeckt'"
  );
  assert.equal(
    rejectionClaim.claimId,
    "SCH-2026-00103",
    "Claim ID should be SCH-2026-00103"
  );
  assert.equal(
    rejectionClaim.stage2.reasoning,
    "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
    "Reasoning should match the criterion"
  );

  // Run the regulation
  const result = run(rejectionClaim);

  // Check that stage4 is set correctly
  assert.ok(result.stage4, "stage4 block should be present");

  // The main criterion: system should create a rejection letter
  assert.ok(
    result.stage4.rejectionLetter,
    "Should create a rejection letter"
  );

  // The letter must contain the claim number (Schadennummer)
  const letter = result.stage4.rejectionLetter as string;
  assert.ok(
    letter.includes("SCH-2026-00103"),
    "Rejection letter must contain the claim number (SCH-2026-00103)"
  );

  // The letter must contain the reason in understandable language
  assert.ok(
    letter.includes("Gebäudehaftpflicht") &&
    letter.includes("Schäden Dritter"),
    "Rejection letter must contain the reason about third-party damage"
  );

  // The letter must contain information about the 1-month objection period - specifically 1 month
  // Check that it contains both a time reference and the month unit together
  const hasOneMonth = /1\s*monat/i.test(letter) || /innerhalb\s+von\s+1\s*monat/i.test(letter) || /1-monatigen/i.test(letter) || /1\s*Monat[e]*\s+(Frist|Widerspruch)/i.test(letter);
  assert.ok(
    hasOneMonth,
    "Rejection letter must specifically mention 1 month for objection period (e.g., 'innerhalb von 1 Monat' or '1-monatige Frist'), not 2 weeks or 3 months"
  );

  // Check that trace entry was added
  assert.ok(result.trace.length > 0, "Trace should have entries");
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Last trace entry should be from stage 4");
  assert.equal(lastEntry.action, "reguliert", "Last trace action should be 'reguliert'");
});

test("[T4-REQ-005] Mit verschiedenem Grund auch Ablehnungsschreiben mit angepasstem Grund erstellen", () => {
  // Load rejection candidate fixture and modify it
  const fixturePath = new URL(
    "../../../fixtures/3-4/ablehnungskandidat.json",
    import.meta.url
  );
  const modifiedClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Modify the claim ID and reasoning to simulate a different rejection scenario
  modifiedClaim.claimId = "SCH-2026-00105";
  const differentReasoning = "Der Versicherungsnehmer hat die Obliegenheit verletzt: Spätmeldung nach 12 Monaten statt 7 Tagen.";
  modifiedClaim.stage2.reasoning = differentReasoning;

  // Verify conditions
  assert.equal(modifiedClaim.stage3.assessedAmount, 0);
  assert.equal(modifiedClaim.stage2.coverageDecision, "nicht gedeckt");

  // Run the regulation
  const result = run(modifiedClaim);

  // Check that stage4 is set correctly
  assert.ok(result.stage4, "stage4 block should be present");

  // The letter must be created
  assert.ok(
    result.stage4.rejectionLetter,
    "Should create a rejection letter for different rejection reason"
  );

  // The letter must contain the new claim number
  const letter = result.stage4.rejectionLetter as string;
  assert.ok(
    letter.includes("SCH-2026-00105"),
    "Rejection letter must contain the modified claim number (SCH-2026-00105)"
  );

  // The letter must contain the modified reason
  assert.ok(
    letter.includes("Obliegenheit") ||
    letter.includes("Spätmeldung"),
    "Rejection letter must contain the modified reason about late notification"
  );

  // The letter must still contain information about the 1-month objection period - specifically 1 month
  const hasOneMonth = /1\s*monat/i.test(letter) || /innerhalb\s+von\s+1\s*monat/i.test(letter) || /1-monatigen/i.test(letter) || /1\s*Monat[e]*\s+(Frist|Widerspruch)/i.test(letter);
  assert.ok(
    hasOneMonth,
    "Rejection letter must specifically mention 1 month for objection period even with different reason"
  );

  // Check trace
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Trace entry should be from stage 4");
  assert.equal(lastEntry.action, "reguliert", "Trace action should be 'reguliert'");
});

test("[T4-REQ-005] Gegeben Ablehnung mit verschiedenem Grund, dann Ablehnungsschreiben mit korrekter 1-Monat-Frist", () => {
  // Load rejection candidate fixture and modify it significantly
  const fixturePath = new URL(
    "../../../fixtures/3-4/ablehnungskandidat.json",
    import.meta.url
  );
  const modifiedClaim = JSON.parse(readFileSync(fixturePath, "utf-8"));

  // Modify to simulate a completely different rejection reason to ensure 1-month deadline is not hardcoded
  modifiedClaim.claimId = "SCH-2026-00106";
  const differentReasoning = "Der Versicherungsschutz war zum Zeitpunkt des Schadeneintritts nicht aktiv (Vertrag erloschen).";
  modifiedClaim.stage2.reasoning = differentReasoning;
  modifiedClaim.stage2.coverageDecision = "nicht gedeckt";

  // Verify input conditions
  assert.equal(modifiedClaim.stage3.assessedAmount, 0);
  assert.equal(modifiedClaim.stage2.coverageDecision, "nicht gedeckt");

  // Run the regulation
  const result = run(modifiedClaim);

  // Check that stage4 is set correctly
  assert.ok(result.stage4, "stage4 block should be present");
  assert.equal(result.stage4.settlementDecision, "Ablehnung");

  // The letter must be created
  assert.ok(
    result.stage4.rejectionLetter,
    "Should create a rejection letter"
  );

  const letter = result.stage4.rejectionLetter as string;

  // Verify the letter contains the modified claim number
  assert.ok(
    letter.includes("SCH-2026-00106"),
    "Rejection letter must contain the modified claim number"
  );

  // Verify the letter contains the modified reason
  assert.ok(
    letter.includes("Versicherungsschutz") ||
    letter.includes("Vertrag"),
    "Rejection letter must contain the modified reason about contract status"
  );

  // The critical check: letter must contain exactly 1 month deadline, not 2 weeks or 3 months
  // This is the main criterion that was failing in the previous test
  const hasExactlyOneMonthDeadline = /1\s*monat/i.test(letter) || /innerhalb\s+von\s+1\s*monat/i.test(letter) || /1-monatigen/i.test(letter) || /1\s*Monat[e]*\s+(Frist|Widerspruch)/i.test(letter);
  assert.ok(
    hasExactlyOneMonthDeadline,
    "Rejection letter MUST specifically state 1 month deadline for objection, not 2 weeks or 3 months or any other period"
  );

  // Additional validation: ensure it's not saying 2 weeks or other periods
  const hasTwoWeeks = /2\s*wochen/i.test(letter) || /14\s*tage/i.test(letter);
  assert.ok(
    !hasTwoWeeks,
    "Rejection letter must NOT contain 2 weeks deadline (should be 1 month)"
  );

  const hasThreeMonths = /3\s*monat/i.test(letter);
  assert.ok(
    !hasThreeMonths,
    "Rejection letter must NOT contain 3 months deadline (should be 1 month)"
  );

  // Check that trace entry was added
  assert.ok(result.trace.length > 0, "Trace should have entries");
  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Last trace entry should be from stage 4");
  assert.equal(lastEntry.action, "reguliert", "Last trace action should be 'reguliert'");
});
