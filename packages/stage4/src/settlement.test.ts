import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixtures
import standardfallInput from "../../../fixtures/3-4/standardfall.json" assert { type: "json" };
import grenzfallInput from "../../../fixtures/3-4/grenzfall.json" assert { type: "json" };
import ablehnungskandidatInput from "../../../fixtures/3-4/ablehnungskandidat.json" assert { type: "json" };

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

test("[T4-REQ-002] Gegeben unter Vorbehalt, stage4-Block mit Zahlung und payoutAmount", () => {
  const claim = structuredClone(grenzfallInput) as unknown as Claim;

  // Modify the assessed amount to verify the payout follows the amount, not the fixture value
  if (claim.stage3) {
    claim.stage3.assessedAmount = 999.75;
    claim.stage3.calculation = "1.249,75 € − 250,00 € SB = 999,75 €";
  }

  // Verify input conditions
  assert.equal(claim.stage2?.coverageDecision, "unter Vorbehalt", "Case must have coverage 'unter Vorbehalt'");
  assert.equal(claim.stage3?.provisional, false, "Case must have non-provisional assessment");
  assert.equal(claim.stage3?.assessedAmount, 999.75, "Case must have assessed amount");
  assert.ok(claim.stage1?.claimant?.name, "Case must have claimant name");
  assert.ok(claim.stage1?.claimant?.contact, "Case must have claimant contact");

  const result = run(claim);

  // Check stage4 block was created with correct values
  assert.ok(result.stage4, "stage4 block must exist");
  assert.equal(result.stage4.settlementDecision, "Zahlung", "settlementDecision must be 'Zahlung'");
  assert.equal(result.stage4.payoutAmount, 999.75, "payoutAmount must equal assessed amount");
  assert.ok(result.stage4.completedAt, "stage4 must have completedAt timestamp");
});

test("[T4-REQ-002] Wenn Vorbehalt-Fall, coverageNote aus stage2.reasoning im stage4", () => {
  const claim = structuredClone(grenzfallInput) as unknown as Claim;

  // Verify input condition: coverageDecision is "unter Vorbehalt" and reasoning exists
  assert.equal(claim.stage2?.coverageDecision, "unter Vorbehalt", "Case must have 'unter Vorbehalt' coverage decision");
  assert.ok(claim.stage2?.reasoning, "Case must have reasoning from stage2");

  const result = run(claim);

  // Check that coverageNote in stage4 is populated with stage2 reasoning
  assert.ok(result.stage4, "stage4 block must exist");
  assert.ok(result.stage4.coverageNote, "stage4 must have coverageNote field");
  assert.equal(result.stage4.coverageNote, claim.stage2?.reasoning, "coverageNote must equal stage2 reasoning");
});

test("[T4-REQ-002] Wenn Vorbehalt-Fall abgeschlossen, Trace-Eintrag mit reguliert und Notiz", () => {
  const claim = structuredClone(grenzfallInput) as unknown as Claim;
  const traceCountBefore = claim.trace.length;

  const result = run(claim);

  // Check that exactly one trace entry was added
  assert.equal(result.trace.length, traceCountBefore + 1, "Exactly one trace entry must be added");

  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Trace entry must have stage 4");
  assert.equal(lastEntry.action, "reguliert", "Trace entry action must be 'reguliert'");
  assert.ok(lastEntry.at, "Trace entry must have 'at' timestamp");
  assert.ok(lastEntry.note, "Trace entry must have a note");
});

test("[T4-REQ-003] Gegeben nicht gedeckter Fall, stage4-Block mit Ablehnung und payoutAmount 0", () => {
  const claim = structuredClone(ablehnungskandidatInput) as unknown as Claim;

  // Modify the assessed amount to verify behavior with different values
  if (claim.stage3) {
    claim.stage3.assessedAmount = 500.0;
    claim.stage3.calculation = "Modifiziert für Test";
  }

  // Verify input conditions: not covered
  assert.equal(claim.stage2?.coverageDecision, "nicht gedeckt", "Case must have coverage 'nicht gedeckt'");
  assert.ok(claim.stage1?.claimant?.name, "Case must have claimant name");
  assert.ok(claim.stage1?.claimant?.contact, "Case must have claimant contact");

  const result = run(claim);

  // Check stage4 block was created with rejection decision
  assert.ok(result.stage4, "stage4 block must exist");
  assert.equal(result.stage4.settlementDecision, "Ablehnung", "settlementDecision must be 'Ablehnung'");
  assert.equal(result.stage4.payoutAmount, 0, "payoutAmount must be 0 for rejection");
  assert.ok(result.stage4.completedAt, "stage4 must have completedAt timestamp");
});

test("[T4-REQ-003] Gegeben Ablehnungsfall abgeschlossen, Trace-Eintrag mit reguliert und Notiz", () => {
  const claim = structuredClone(ablehnungskandidatInput) as unknown as Claim;
  const traceCountBefore = claim.trace.length;

  // Verify input condition: not covered
  assert.equal(claim.stage2?.coverageDecision, "nicht gedeckt", "Case must have coverage 'nicht gedeckt'");

  const result = run(claim);

  // Check that exactly one trace entry was added
  assert.equal(result.trace.length, traceCountBefore + 1, "Exactly one trace entry must be added");

  const lastEntry = result.trace[result.trace.length - 1];
  assert.equal(lastEntry.stage, 4, "Trace entry must have stage 4");
  assert.equal(lastEntry.action, "reguliert", "Trace entry action must be 'reguliert'");
  assert.ok(lastEntry.at, "Trace entry must have 'at' timestamp");
  assert.ok(lastEntry.note, "Trace entry must have a note");
});

test("[T4-REQ-003] Wenn Ablehnungsfall, rejectionLetter enthält Schadennummer, Begründung und Frist", () => {
  const claim = structuredClone(ablehnungskandidatInput) as unknown as Claim;

  // Verify input conditions
  assert.equal(claim.stage2?.coverageDecision, "nicht gedeckt", "Case must have coverage 'nicht gedeckt'");
  assert.ok(claim.stage2?.reasoning, "Case must have reasoning from stage2");
  assert.ok(claim.claimId, "Case must have claimId");

  const result = run(claim);

  // Check that rejectionLetter exists and contains required content
  assert.ok(result.stage4?.rejectionLetter, "stage4 must have rejectionLetter");

  const letter = result.stage4.rejectionLetter;

  // Verify claim ID is included
  assert.ok(letter.includes(claim.claimId), "Letter must contain claim ID");

  // Verify reasoning is included
  assert.ok(letter.includes(claim.stage2!.reasoning), "Letter must contain the reasoning from stage2");

  // Verify dispute deadline is included
  assert.ok(letter.includes("Monat") || letter.includes("monat"), "Letter must mention the dispute period");
});

test("[T4-REQ-004] Gegeben gedeckter Fall mit stage4.assignedTo, bleibt Zuweisung erhalten", () => {
  const claim = structuredClone(standardfallInput) as unknown as Claim;

  // Initialize stage4 block with assignedTo from UI
  if (!claim.stage4) {
    claim.stage4 = {};
  }
  claim.stage4.assignedTo = "Maria Schmidt";

  // Modify assessed amount to verify assignedTo is independent of amount
  if (claim.stage3) {
    claim.stage3.assessedAmount = 1234.56;
    claim.stage3.calculation = "2.340,00 € KVA − 1.105,44 € SB = 1.234,56 €";
  }

  // Verify input conditions
  assert.equal(claim.stage2?.coverageDecision, "gedeckt", "Case must have coverage 'gedeckt'");
  assert.equal(claim.stage3?.provisional, false, "Case must have non-provisional assessment");
  assert.equal(claim.stage3?.assessedAmount, 1234.56, "Case must have modified assessed amount");
  assert.equal(claim.stage4?.assignedTo, "Maria Schmidt", "Input must have stage4.assignedTo = 'Maria Schmidt'");

  const result = run(claim);

  // Check that stage4 block preserves assignedTo
  assert.ok(result.stage4, "stage4 block must exist");
  assert.equal(result.stage4.assignedTo, "Maria Schmidt", "assignedTo must remain 'Maria Schmidt' after processing");
  assert.equal(result.stage4.payoutAmount, 1234.56, "payoutAmount must follow the assessed amount");
  assert.equal(result.stage4.settlementDecision, "Zahlung", "settlementDecision must be 'Zahlung'");
});

test("[T4-REQ-004] Gegeben gedeckter Fall ohne stage4.assignedTo, bleibt leer", () => {
  const claim = structuredClone(standardfallInput) as unknown as Claim;

  // Initialize stage4 block without assignedTo - simulate UI not assigning anyone yet
  if (!claim.stage4) {
    claim.stage4 = {};
  }
  // Don't set assignedTo

  // Verify input conditions
  assert.equal(claim.stage2?.coverageDecision, "gedeckt", "Case must have coverage 'gedeckt'");
  assert.equal(claim.stage3?.provisional, false, "Case must have non-provisional assessment");
  assert.ok(!claim.stage4?.assignedTo, "Input must not have stage4.assignedTo");

  const result = run(claim);

  // Check that stage4 block has no assignedTo
  assert.ok(result.stage4, "stage4 block must exist");
  // assignedTo should either not exist or be undefined/empty
  assert.ok(!result.stage4.assignedTo, "assignedTo must remain empty when not set in input");
  assert.equal(result.stage4.settlementDecision, "Zahlung", "settlementDecision must be 'Zahlung'");
});

test("[T4-REQ-004] Gegeben nicht gedeckter Fall mit stage4.assignedTo, bleibt Zuweisung bei Ablehnung erhalten", () => {
  const claim = structuredClone(ablehnungskandidatInput) as unknown as Claim;

  // Initialize stage4 block with assignedTo from UI
  if (!claim.stage4) {
    claim.stage4 = {};
  }
  claim.stage4.assignedTo = "Klaus Meyer";

  // Verify input conditions
  assert.equal(claim.stage2?.coverageDecision, "nicht gedeckt", "Case must have coverage 'nicht gedeckt'");
  assert.equal(claim.stage4?.assignedTo, "Klaus Meyer", "Input must have stage4.assignedTo = 'Klaus Meyer'");

  const result = run(claim);

  // Check that stage4 block preserves assignedTo even for rejection
  assert.ok(result.stage4, "stage4 block must exist");
  assert.equal(result.stage4.assignedTo, "Klaus Meyer", "assignedTo must remain 'Klaus Meyer' after rejection");
  assert.equal(result.stage4.settlementDecision, "Ablehnung", "settlementDecision must be 'Ablehnung'");
  assert.equal(result.stage4.payoutAmount, 0, "payoutAmount must be 0 for rejection");
});
