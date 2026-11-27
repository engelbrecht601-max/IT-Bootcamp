import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Criterion 1: No phone, no email → marked as callback not possible
test("[T1-REQ-005] Gegeben Meldung ohne Telefonnummer und ohne E-Mail, wenn verarbeitet, dann wird das als Rückruf nicht möglich markiert", () => {
  const incoming: Claim = {
    claimId: "SCH-2026-00501",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-27T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "2026-11-25",
        description: "Schaden am Dach",
        claimantName: "Max Mustermann",
        claimantContact: ""
      }
    }
  };

  const result = run(incoming);

  // Should be processed successfully
  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.meta.currentStage, 2, "claim should advance to stage 2");
  assert(!result.error, "no error block should be present");

  // Should be marked as callback not possible
  assert.equal(
    (result.stage1 as any).callbackNotPossible,
    true,
    "callbackNotPossible must be true when no phone and no email"
  );
});

// Criterion 2: Phone but no email → NOT marked as callback not possible
test("[T1-REQ-005] Gegeben Meldung mit Telefonnummer aber ohne E-Mail, wenn verarbeitet, dann wird das nicht als Rückruf nicht möglich markiert", () => {
  const incoming: Claim = {
    claimId: "SCH-2026-00502",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-27T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "2026-11-25",
        description: "Schaden am Dach",
        claimantName: "Anna Schmidt",
        claimantContact: "+49-123-456789"
      }
    }
  };

  const result = run(incoming);

  // Should be processed successfully
  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.meta.currentStage, 2, "claim should advance to stage 2");
  assert(!result.error, "no error block should be present");

  // Should NOT be marked as callback not possible
  assert.equal(
    (result.stage1 as any).callbackNotPossible,
    false,
    "callbackNotPossible must be false when phone is available"
  );
});

// Criterion 3: Email but no phone → NOT marked as callback not possible
test("[T1-REQ-005] Gegeben Meldung mit E-Mail aber ohne Telefonnummer, wenn verarbeitet, dann wird das nicht als Rückruf nicht möglich markiert", () => {
  const incoming: Claim = {
    claimId: "SCH-2026-00503",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-27T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "E-Mail",
      answers: {
        policyNumber: "GH-4711587",
        incidentDate: "2026-11-26",
        description: "Personenschaden durch Sturz",
        claimantName: "Peter Müller",
        claimantContact: "peter.mueller@example.org",
        injury: "Knöchel verstaucht"
      }
    }
  };

  const result = run(incoming);

  // Should be processed successfully
  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.meta.currentStage, 2, "claim should advance to stage 2");
  assert(!result.error, "no error block should be present");

  // Should NOT be marked as callback not possible
  assert.equal(
    (result.stage1 as any).callbackNotPossible,
    false,
    "callbackNotPossible must be false when email is available"
  );
});
