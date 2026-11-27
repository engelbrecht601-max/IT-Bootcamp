import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";
import standardfallFixture from "../../../fixtures/3-4/standardfall.json" assert { type: "json" };
import grenzfallFixture from "../../../fixtures/3-4/grenzfall.json" assert { type: "json" };
import ablehnungskandidatFixture from "../../../fixtures/3-4/ablehnungskandidat.json" assert { type: "json" };

// T4-REQ-001: Freigabe eines Falles bis 10.000€
test("[T4-REQ-001] Gegeben gedeckter Fall mit abgeschlossener Bewertung, dann wird Zahlung freigegeben", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  const result = run(claim);

  // Verify that stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify settlementDecision is "Zahlung"
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify payoutAmount equals the assessed amount
  assert.equal(
    result.stage4.payoutAmount,
    2090.0,
    "payoutAmount should equal the assessed amount of 2090€"
  );

  // Verify completedAt is set
  assert(result.stage4.completedAt, "completedAt should be set");

  // Verify a new trace entry was added
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(lastTrace.stage, 4, "last trace entry should be from stage 4");
  assert.equal(lastTrace.action, "reguliert", "trace action should be 'reguliert'");

  // Verify the claimant name from stage1 (Jonas Albers) is accessible
  assert(result.stage1, "stage1 should exist");
  assert.equal(
    result.stage1.claimant.name,
    "Jonas Albers",
    "claimant name should be Jonas Albers"
  );

  // Verify recipient is documented in stage4 result
  assert(result.stage4, "stage4 should exist");
  assert.equal(
    result.stage4.recipient,
    "Jonas Albers",
    "recipient in stage4 result should be Jonas Albers"
  );
});

// Test with modified amount to verify implementation doesn't hardcode values
test("[T4-REQ-001] Gegeben anderer bewerteter Betrag, dann wird dieser Betrag freigegeben", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Modify the assessed amount to verify the implementation uses the actual value
  if (!claim.stage3) claim.stage3 = { assessedAmount: 5500.0, provisional: false };
  else {
    claim.stage3.assessedAmount = 5500.0;
    claim.stage3.provisional = false;
  }
  claim.stage3.calculation = "7.000,00 € KVA − 1.500,00 € SB = 5.500,00 €";

  const result = run(claim);

  // Verify payoutAmount matches the modified assessed amount
  assert(result.stage4, "stage4 should exist");
  assert.equal(
    result.stage4.payoutAmount,
    5500.0,
    "payoutAmount should equal the modified assessed amount of 5500€"
  );

  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should still be 'Zahlung'"
  );

  // Verify recipient is documented in stage4 result
  assert.equal(
    result.stage4.recipient,
    "Jonas Albers",
    "recipient should be documented from stage1"
  );
});

// T4-REQ-001: Freigabe nur mit bekanntem Empfänger
test("[T4-REQ-001] Gegeben fehlender Empfänger, dann wird keine Zahlung freigegeben", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Remove the claimant name
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "";
  }

  assert.throws(
    () => run(claim),
    /noch nicht implementiert/,
    "settlement should not be approved without a known recipient"
  );
});

// T4-REQ-002: Zahlung bei "unter Vorbehalt"
test("[T4-REQ-002] Gegeben unter Vorbehalt mit abgeschlossener Bewertung, dann wird Zahlung freigegeben", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  const result = run(claim);

  // Verify that stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify settlementDecision is "Zahlung"
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify payoutAmount equals the assessed amount
  assert.equal(
    result.stage4.payoutAmount,
    1250.0,
    "payoutAmount should equal the assessed amount of 1250€"
  );

  // Verify completedAt is set
  assert(result.stage4.completedAt, "completedAt should be set");

  // Verify a new trace entry was added
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(lastTrace.stage, 4, "last trace entry should be from stage 4");
  assert.equal(lastTrace.action, "reguliert", "trace action should be 'reguliert'");

  // Verify the claimant name from stage1 is documented
  assert(result.stage4, "stage4 should exist");
  assert.equal(
    result.stage4.recipient,
    "Emre Yıldız",
    "recipient in stage4 result should be from stage1 claimant"
  );
});

// T4-REQ-002: Verifying implementation with modified amount
test("[T4-REQ-002] Gegeben unter Vorbehalt mit anderer Bewertung, dann wird dieser Betrag freigegeben", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Modify the assessed amount to verify the implementation uses the actual value
  if (!claim.stage3) claim.stage3 = { assessedAmount: 3500.0, provisional: false };
  else {
    claim.stage3.assessedAmount = 3500.0;
    claim.stage3.provisional = false;
  }

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify payoutAmount matches the modified assessed amount
  assert.equal(
    result.stage4.payoutAmount,
    3500.0,
    "payoutAmount should equal the modified assessed amount of 3500€"
  );

  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify recipient is documented in stage4 result
  assert.equal(
    result.stage4.recipient,
    "Emre Yıldız",
    "recipient should be documented from stage1"
  );
});

// T4-REQ-002: Verifying with modified name
test("[T4-REQ-002] Gegeben unter Vorbehalt mit anderer Name, dann wird neuer Name als Empfänger dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Modify the claimant name to verify it is properly used
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "Eva Muster";
  }

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify recipient is the modified name
  assert.equal(
    result.stage4.recipient,
    "Eva Muster",
    "recipient should be the modified name 'Eva Muster'"
  );

  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should still be 'Zahlung'"
  );
});

// T4-REQ-003: Ablehnung eines nicht gedeckten Falles
test("[T4-REQ-003] Gegeben nicht gedeckter Fall, dann wird Ablehnung entschieden", () => {
  const claim = JSON.parse(JSON.stringify(ablehnungskandidatFixture)) as Claim;

  const result = run(claim);

  // Verify that stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify settlementDecision is "Ablehnung"
  assert.equal(
    result.stage4.settlementDecision,
    "Ablehnung",
    "settlementDecision should be 'Ablehnung' for non-covered case"
  );

  // Verify completedAt is set
  assert(result.stage4.completedAt, "completedAt should be set");

  // Verify a new trace entry was added
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(lastTrace.stage, 4, "last trace entry should be from stage 4");
  assert.equal(lastTrace.action, "reguliert", "trace action should be 'reguliert'");

  // Verify the claim ID matches the rejection candidate
  assert.equal(
    result.claimId,
    "SCH-2026-00103",
    "claimId should be SCH-2026-00103"
  );
});

// T4-REQ-003: Verification with modified not-covered claim
test("[T4-REQ-003] Gegeben anderer nicht gedeckter Fall mit anderer Schadennummer, dann wird Ablehnung entschieden", () => {
  const claim = JSON.parse(JSON.stringify(ablehnungskandidatFixture)) as Claim;

  // Modify the claim data to verify implementation doesn't hardcode
  claim.claimId = "SCH-2026-00104";
  if (claim.stage2) {
    claim.stage2.coverageDecision = "nicht gedeckt";
    claim.stage2.reasoning = "Ein anderer Grund für Ablehnung";
  }
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "Max Müller";
  }

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify settlementDecision is "Ablehnung"
  assert.equal(
    result.stage4.settlementDecision,
    "Ablehnung",
    "settlementDecision should be 'Ablehnung' for modified not-covered case"
  );

  // Verify claim ID is preserved
  assert.equal(
    result.claimId,
    "SCH-2026-00104",
    "modified claimId should be preserved"
  );
});

// T4-REQ-003: Ablehnungsschreiben mit Schadennummer
test("[T4-REQ-003] Gegeben nicht gedeckter Fall, dann enthält Ablehnungsschreiben die Schadennummer", () => {
  const claim = JSON.parse(JSON.stringify(ablehnungskandidatFixture)) as Claim;

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify rejectionLetter exists
  assert(result.stage4.rejectionLetter, "rejectionLetter should be created for rejection");

  const rejectionLetter = result.stage4.rejectionLetter as string;

  // Verify rejectionLetter contains the claim ID
  assert(
    rejectionLetter.includes(claim.claimId),
    `rejectionLetter should contain the claim ID ${claim.claimId}`
  );

  // Verify rejectionLetter contains the claim ID in the expected format
  assert(
    rejectionLetter.includes("SCH-2026-00103"),
    "rejectionLetter should contain the specific claim ID SCH-2026-00103"
  );
});

// T4-REQ-003: Ablehnungsschreiben mit Begründung
test("[T4-REQ-003] Gegeben nicht gedeckter Fall, dann enthält Ablehnungsschreiben die Begründung aus stage2", () => {
  const claim = JSON.parse(JSON.stringify(ablehnungskandidatFixture)) as Claim;

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify rejectionLetter exists
  assert(result.stage4.rejectionLetter, "rejectionLetter should be created for rejection");

  const rejectionLetter = result.stage4.rejectionLetter as string;

  // Verify rejectionLetter contains the reasoning
  const reasoning = (claim.stage2?.reasoning as string) || "";
  assert(
    rejectionLetter.includes(reasoning),
    `rejectionLetter should contain the reasoning from stage2: "${reasoning}"`
  );
});

// T4-REQ-003: Ablehnungsschreiben mit Widerspruchsrecht
test("[T4-REQ-003] Gegeben nicht gedeckter Fall, dann enthält Ablehnungsschreiben einen Hinweis auf Widerspruchsrecht mindestens einen Monat", () => {
  const claim = JSON.parse(JSON.stringify(ablehnungskandidatFixture)) as Claim;

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify rejectionLetter exists
  assert(result.stage4.rejectionLetter, "rejectionLetter should be created for rejection");

  const rejectionLetter = result.stage4.rejectionLetter as string;

  // Verify rejectionLetter contains notice about right of appeal
  const letterLower = rejectionLetter.toLowerCase();
  const hasMonthNotice = letterLower.includes("monat") || letterLower.includes("month");
  assert(hasMonthNotice, "rejectionLetter should contain notice about right of appeal with time period (at least one month)");

  // Verify it mentions appeal/objection rights specifically
  const hasAppealNotice =
    letterLower.includes("widerspruch") ||
    letterLower.includes("einspruch") ||
    letterLower.includes("appeal") ||
    letterLower.includes("recht");
  assert(hasAppealNotice, "rejectionLetter should mention the right to appeal/object (Widerspruch/Einspruch)");
});

// T4-REQ-003: Ablehnungsschreiben mit abgewandelter Begründung
test("[T4-REQ-003] Gegeben nicht gedeckter Fall mit anderer Begründung, dann wird diese im Ablehnungsschreiben verwendet", () => {
  const claim = JSON.parse(JSON.stringify(ablehnungskandidatFixture)) as Claim;

  // Modify the reasoning to verify it's actually used
  const modifiedReasoning = "Dies ist eine andere Begründung für die Ablehnung.";
  if (claim.stage2) {
    claim.stage2.reasoning = modifiedReasoning;
  }

  const result = run(claim);

  // Verify stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify rejectionLetter exists
  assert(result.stage4.rejectionLetter, "rejectionLetter should be created for rejection");

  const rejectionLetter = result.stage4.rejectionLetter as string;

  // Verify rejectionLetter contains the modified reasoning
  assert(
    rejectionLetter.includes(modifiedReasoning),
    `rejectionLetter should contain the modified reasoning: "${modifiedReasoning}"`
  );
});

// T4-REQ-004: Zurückgabe bei vorläufiger Bewertung
test("[T4-REQ-004] Gegeben unter Vorbehalt mit vorläufiger Bewertung, dann wird Fall an Bewertung zurückgegeben", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Set assessment to provisional to trigger return
  if (!claim.stage3) claim.stage3 = { assessedAmount: 1250.0, provisional: true };
  else {
    claim.stage3.provisional = true;
  }

  const result = run(claim);

  // Verify that stage4 block was NOT created
  assert(!result.stage4, "stage4 block should NOT exist for provisional assessment");

  // Verify error is set with correct code
  assert(result.error, "error should be set");
  assert.equal(
    result.error.code,
    "RUECKGABE_BEWERTUNG",
    "error code should be 'RUECKGABE_BEWERTUNG'"
  );

  // Verify error message is set
  assert(result.error.message, "error message should be set");

  // Verify error stage is correct
  assert.equal(result.error.stage, 4, "error stage should be 4");

  // Verify a trace entry with 'abgebrochen' was added
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(lastTrace.stage, 4, "last trace entry should be from stage 4");
  assert.equal(lastTrace.action, "abgebrochen", "trace action should be 'abgebrochen'");
});

// T4-REQ-004: Zurückgabe mit anderer Bewertung
test("[T4-REQ-004] Gegeben unter Vorbehalt mit anderer Bewertung und vorläufig, dann wird Fall zurückgegeben", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Modify claimant name and amount, but keep provisional true
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "Maria Schmidt";
  }
  if (!claim.stage3) claim.stage3 = { assessedAmount: 5000.0, provisional: true };
  else {
    claim.stage3.assessedAmount = 5000.0;
    claim.stage3.provisional = true;
  }
  claim.claimId = "SCH-2026-00105";

  const result = run(claim);

  // Verify that stage4 block was NOT created
  assert(!result.stage4, "stage4 block should NOT exist even with different amount");

  // Verify error is set with correct code
  assert(result.error, "error should be set");
  assert.equal(
    result.error.code,
    "RUECKGABE_BEWERTUNG",
    "error code should be 'RUECKGABE_BEWERTUNG' regardless of amount"
  );

  // Verify claim ID is preserved in error context
  assert.equal(
    result.claimId,
    "SCH-2026-00105",
    "claimId should be preserved"
  );
});

// T4-REQ-005: Doppelverarbeitung verhindern
test("[T4-REQ-005] Gegeben Fall mit bestehendem stage4 Block, dann wird Fehler zurückgegeben und kein neuer Block erstellt", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Add an existing stage4 block to simulate already-processed case
  const originalStage4 = {
    settlementDecision: "Zahlung",
    payoutAmount: 2090.0,
    recipient: "Jonas Albers",
    completedAt: "2026-11-07T09:00:00Z",
  };
  claim.stage4 = originalStage4;

  // Record the original trace length and content
  const originalTraceLength = claim.trace.length;
  const originalLastTrace = JSON.stringify(claim.trace[claim.trace.length - 1]);

  // Attempt to run should throw error
  let errorThrown = false;
  let errorMessage = "";
  try {
    run(claim);
  } catch (error) {
    errorThrown = true;
    errorMessage = (error as Error).message;
  }

  // Verify error was thrown
  assert(errorThrown, "Error should be thrown when stage4 block already exists");

  // Verify error message contains "Doppelverarbeitung"
  assert(
    errorMessage.includes("Doppelverarbeitung"),
    `Error message should contain 'Doppelverarbeitung', got: ${errorMessage}`
  );

  // Verify that stage4 block is NOT modified
  assert.deepEqual(
    claim.stage4,
    originalStage4,
    "stage4 block should not be modified"
  );

  // Verify that no new trace entry was added
  assert.equal(
    claim.trace.length,
    originalTraceLength,
    "No new trace entry should be added when error is thrown"
  );

  // Verify the last trace entry is still the original one
  assert.equal(
    JSON.stringify(claim.trace[claim.trace.length - 1]),
    originalLastTrace,
    "Last trace entry should remain unchanged"
  );
});

// T4-REQ-005: Doppelverarbeitung verhindern mit modifizierter Akte
test("[T4-REQ-005] Gegeben anderer Fall mit bestehendem stage4 Block und anderer Schadennummer, dann wird Fehler zurückgegeben", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Modify claim data
  claim.claimId = "SCH-2026-00106";
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "Eva Muster";
  }

  // Add an existing stage4 block from previous processing
  const originalStage4 = {
    settlementDecision: "Zahlung",
    payoutAmount: 1500.0,
    recipient: "Eva Muster",
    completedAt: "2026-11-06T14:30:00Z",
  };
  claim.stage4 = originalStage4;

  // Record original trace state
  const originalTraceLength = claim.trace.length;

  // Attempt to run should throw error
  let errorThrown = false;
  try {
    run(claim);
  } catch (error) {
    errorThrown = true;
  }

  // Verify error was thrown
  assert(errorThrown, "Error should be thrown when stage4 block already exists, regardless of claim data");

  // Verify that stage4 block is NOT modified
  assert.deepEqual(
    claim.stage4,
    originalStage4,
    "stage4 block should remain unchanged even with different claim data"
  );

  // Verify that no new trace entry was added
  assert.equal(
    claim.trace.length,
    originalTraceLength,
    "No new trace entry should be added, regardless of claim data"
  );
});

// T4-REQ-005: Normale Verarbeitung ohne bestehendes stage4 Block
test("[T4-REQ-005] Gegeben Fall ohne stage4 Block, dann wird normal ein stage4 Block erstellt", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Ensure stage4 doesn't exist initially
  assert(!claim.stage4, "claim should not have stage4 block initially");

  // Record the trace length before processing
  const traceBeforeLength = claim.trace.length;

  const result = run(claim);

  // Verify that stage4 block was created
  assert(result.stage4, "stage4 block should be created");

  // Verify the settlement decision is correct
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify payoutAmount is set
  assert.equal(
    result.stage4.payoutAmount,
    2090.0,
    "payoutAmount should be set correctly"
  );

  // Verify recipient is set
  assert.equal(
    result.stage4.recipient,
    "Jonas Albers",
    "recipient should be set from stage1"
  );

  // Verify that exactly one new trace entry was added
  assert.equal(
    result.trace.length,
    traceBeforeLength + 1,
    "Exactly one new trace entry should be added"
  );

  // Verify the new trace entry is from stage 4
  const newTraceEntry = result.trace[result.trace.length - 1];
  assert.equal(newTraceEntry.stage, 4, "New trace entry should be from stage 4");
  assert.equal(newTraceEntry.action, "reguliert", "New trace entry action should be 'reguliert'");
});

// T4-REQ-006: Regress dokumentieren
test("[T4-REQ-006] Gegeben Fall mit Hinweis auf übertragenes Winterdienst, dann wird Regress gegenüber Mietern dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Verify the fixture has the winter service hint
  assert(claim.stage2?.hints, "stage2 should have hints");
  assert(
    claim.stage2.hints.some((hint) => hint.includes("Winterdienst")),
    "fixture should have a hint about Winterdienst"
  );

  const result = run(claim);

  // Verify that stage4 block was created
  assert(result.stage4, "stage4 block should exist");

  // Verify that regress is documented
  assert(
    result.stage4.regress,
    "regress field should be populated when transferred service is mentioned"
  );

  // Verify that regress contains "Mieter"
  assert(
    Array.isArray(result.stage4.regress),
    "regress should be an array"
  );

  assert(
    result.stage4.regress.includes("Mieter"),
    "regress should contain 'Mieter' when winter service is transferred to tenants"
  );

  // Verify that the settlement was still processed normally
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify exactly one trace entry was added
  assert.equal(
    result.trace[result.trace.length - 1].action,
    "reguliert",
    "trace action should be 'reguliert'"
  );
});

// T4-REQ-006: Regress mit anderer Schadennummer und anderem Betrag
test("[T4-REQ-006] Gegeben anderer Fall mit Winterdienst-Hinweis und anderem Betrag, dann wird Regress dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Modify the claim to have different data
  claim.claimId = "SCH-2026-00107";
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "Maria Schmidt";
  }
  if (claim.stage3) {
    claim.stage3.assessedAmount = 2500.0;
    claim.stage3.calculation = "5.000,00 € Schmerzensgeld × 50 % Haftungsquote = 2.500,00 € − 250,00 € SB = 2.250,00 €";
  }

  const result = run(claim);

  // Verify stage4 was created
  assert(result.stage4, "stage4 block should exist");

  // Verify that regress is still documented despite different data
  assert(
    result.stage4.regress && result.stage4.regress.includes("Mieter"),
    "regress should still be documented with different claim data"
  );

  // Verify the modified amount was used
  assert.equal(
    result.stage4.payoutAmount,
    2500.0,
    "payoutAmount should reflect the modified assessed amount"
  );

  // Verify recipient is the modified name
  assert.equal(
    result.stage4.recipient,
    "Maria Schmidt",
    "recipient should be the modified name"
  );
});

// T4-REQ-006: Kein Regress ohne Hinweis auf übertragene Services
test("[T4-REQ-006] Gegeben Fall ohne Hinweis auf übertragene Services, dann wird kein Regress dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Verify the standard case fixture doesn't have transferred service hints
  if (claim.stage2?.hints) {
    assert(
      !claim.stage2.hints.some(
        (hint) => hint.includes("übertragen") || hint.includes("Winterdienst")
      ),
      "standardfall should not have transferred service hints"
    );
  }

  const result = run(claim);

  // Verify that stage4 block was created
  assert(result.stage4, "stage4 block should exist");

  // Verify that regress is NOT documented (should be undefined or empty)
  if (result.stage4.regress !== undefined) {
    assert(
      result.stage4.regress.length === 0,
      "regress should be empty when no transferred services are mentioned"
    );
  }

  // Verify the settlement was processed normally
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should still be 'Zahlung'"
  );
});

// T4-REQ-006: Regress dokumentieren
test("[T4-REQ-006] Gegeben unter Vorbehalt mit Hinweis auf übertragenes Winterdienst, dann wird Regress gegen Mieter dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  const result = run(claim);

  // Verify that stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify settlementDecision is "Zahlung" (not affected by regress documentation)
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify payoutAmount equals the assessed amount
  assert.equal(
    result.stage4.payoutAmount,
    1250.0,
    "payoutAmount should equal the assessed amount of 1250€"
  );

  // Verify regress is documented - check for any regress-related field or property
  const hasRegressDocumentation =
    result.stage4.regressParty !== undefined ||
    result.stage4.regressNotice !== undefined ||
    result.stage4.regress !== undefined ||
    (typeof result.stage4 === "object" &&
      Object.keys(result.stage4).some(
        (key) =>
          key.toLowerCase().includes("regress") ||
          key.toLowerCase().includes("dritte")
      ));

  assert(
    hasRegressDocumentation,
    "stage4 should contain documentation about regress against third parties"
  );

  // Verify a new trace entry was added
  const lastTrace = result.trace[result.trace.length - 1];
  assert.equal(lastTrace.stage, 4, "last trace entry should be from stage 4");
  assert.equal(lastTrace.action, "reguliert", "trace action should be 'reguliert'");
});

// T4-REQ-006: Regress mit anderer Schadennummer und Hinweis
test("[T4-REQ-006] Gegeben anderer Fall mit Hinweis auf übertragenes Winterdienst, dann wird Regress mit angepassten Daten dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(grenzfallFixture)) as Claim;

  // Modify claim data to verify implementation doesn't hardcode
  claim.claimId = "SCH-2026-00107";
  if (claim.stage1?.claimant) {
    claim.stage1.claimant.name = "Max Mustermann";
  }
  if (claim.stage2) {
    claim.stage2.hints = ["Der Schneeraumdienst war im Mietvertrag auf die Mieter im 1. Stock übertragen."];
  }

  const result = run(claim);

  // Verify that stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify claim ID is preserved
  assert.equal(result.claimId, "SCH-2026-00107", "claimId should be preserved");

  // Verify regress is documented
  const hasRegressDocumentation =
    result.stage4.regressParty !== undefined ||
    result.stage4.regressNotice !== undefined ||
    result.stage4.regress !== undefined ||
    (typeof result.stage4 === "object" &&
      Object.keys(result.stage4).some(
        (key) =>
          key.toLowerCase().includes("regress") ||
          key.toLowerCase().includes("dritte")
      ));

  assert(
    hasRegressDocumentation,
    "stage4 should contain documentation about regress even with different hints"
  );

  // Verify settlement decision is still "Zahlung"
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should still be 'Zahlung'"
  );
});

// T4-REQ-006: Kein Regress ohne Hinweise auf übertragene Dienste
test("[T4-REQ-006] Gegeben gedeckter Fall ohne Hinweis auf übertragene Dienste, dann wird kein Regress dokumentiert", () => {
  const claim = JSON.parse(JSON.stringify(standardfallFixture)) as Claim;

  // Ensure there are no hints about transferred services
  if (!claim.stage2) claim.stage2 = { coverageDecision: "gedeckt" };
  claim.stage2.hints = undefined;

  const result = run(claim);

  // Verify that stage4 block was added
  assert(result.stage4, "stage4 block should exist");

  // Verify settlementDecision is "Zahlung"
  assert.equal(
    result.stage4.settlementDecision,
    "Zahlung",
    "settlementDecision should be 'Zahlung'"
  );

  // Verify NO regress documentation when there are no hints about transferred services
  const hasRegressDocumentation =
    result.stage4.regressParty !== undefined ||
    result.stage4.regressNotice !== undefined ||
    result.stage4.regress !== undefined ||
    (typeof result.stage4 === "object" &&
      Object.keys(result.stage4).some(
        (key) =>
          key.toLowerCase().includes("regress") ||
          key.toLowerCase().includes("dritte")
      ));

  assert(
    !hasRegressDocumentation,
    "stage4 should NOT contain regress documentation when there are no hints about transferred services"
  );
});
