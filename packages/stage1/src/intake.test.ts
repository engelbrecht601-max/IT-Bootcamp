import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to load fixtures
function loadFixture(filename: string): Claim {
  const path = `./fixtures/1-2/${filename}.json`;
  const content = readFileSync(path, "utf-8");
  return JSON.parse(content);
}

// Helper to load incoming claims
function loadIncoming(filename: string): Claim {
  const path = `./akten/eingang/${filename}.json`;
  const content = readFileSync(path, "utf-8");
  return JSON.parse(content);
}

// Criterion 1: Valid complete report → claim saved and ready for transfer
test("[T1-REQ-001] Gegeben vollständige Meldung mit gültiger Scheinnummer, gültigem Schadentag, Hergang, Anspruchsteller und Schadenart, wenn verarbeitet, dann ist Akte gespeichert und bereit zur Übergabe", async () => {
  const incoming = loadIncoming("standardfall");
  const result = run(incoming);

  // Claim should be saved: stage1 block created
  assert(result.stage1, "stage1 block must be created");

  // Should advance to next stage
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // Trace entry with correct action
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage must be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be 'erfasst'");

  // No error
  assert(!result.error, "no error block should be present");

  // Verify stage1 fields are properly set
  assert.equal(result.stage1.policyNumber, "GH-4711023", "policyNumber must be in correct format");
  assert.equal(result.stage1.incidentDate, "2026-11-01", "incidentDate must be in ISO date format");
  assert(result.stage1.completedAt, "completedAt must be set");
  assert(result.stage1.description, "description must be present");
  assert.equal(result.stage1.claimant.name, "Jonas Albers", "claimant name must be set");
  assert.equal(result.stage1.damageType, "Sachschaden", "damageType must be identified correctly");
});

// Criterion 1b: Test with different claim data (modified fixture)
test("[T1-REQ-001] Gegeben vollständige Meldung mit unterschiedlichen Daten (Personenschaden), dann wird die Akte korrekt mit der Schadenart verarbeitet", async () => {
  const incoming = loadIncoming("grenzfall");
  const result = run(incoming);

  // Should have stage1 block
  assert(result.stage1, "stage1 block must be created");

  // Should correctly identify Personenschaden
  assert.equal(result.stage1.damageType, "Personenschaden", "damageType must be Personenschaden for injury cases");

  // Advance to stage 2
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // No error
  assert(!result.error, "no error block should be present");
});

// Criterion 2: Late report → marked with isLateReport flag and trace note
test("[T1-REQ-001] Gegeben Spätmeldung (mehr als sechs Monate zwischen Schadentag und Meldungstag), wenn verarbeitet, dann wird das als Spätmeldung vermerkt", async () => {
  const incoming = loadIncoming("grenzfall");
  const result = run(incoming);

  // Should have isLateReport flag
  assert.equal(result.stage1.isLateReport, true, "isLateReport must be true for late reports");

  // Trace note should mention Spätmeldung
  assert(result.trace[0].note, "trace note must be present");
  assert(result.trace[0].note.includes("Spätmeldung"), "trace note must mention 'Spätmeldung'");

  // Should still advance (not rejected)
  assert.equal(result.meta.currentStage, 2, "claim should still advance despite being late");
});

// Criterion 3: Report from policyholder or property management → marked as possible self-damage
test("[T1-REQ-001] Gegeben Meldung vom Versicherungsnehmer oder Hausverwaltung selbst, wenn verarbeitet, dann wird das als möglicher Eigenschaden vermerkt", async () => {
  const incoming = loadIncoming("ablehnungskandidat");
  const result = run(incoming);

  // Should have isPossibleOwnDamage flag
  assert.equal(result.stage1.isPossibleOwnDamage, true, "isPossibleOwnDamage must be true when property management reports");

  // Trace note should mention Eigenschaden
  assert(result.trace[0].note, "trace note must be present");
  assert(result.trace[0].note.includes("Eigenschaden"), "trace note must mention 'Eigenschaden'");

  // Should still be processed
  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.meta.currentStage, 2, "claim should still advance");
});

// Criterion 4a: Invalid policy number → not created with error
test("[T1-REQ-001] Gegeben Meldung mit ungültiger Versicherungsscheinnummer, wenn verarbeitet, dann wird sie nicht angelegt", async () => {
  const incoming: Claim = {
    claimId: "SCH-2026-99999",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-10T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-10T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "INVALID-SCHEME",
        incidentDate: "2026-11-05",
        description: "Test claim with invalid policy number",
        claimantName: "Test Claimant",
        claimantContact: "test@example.org",
        claimedAmount: "1000 €",
        damagedItem: "Test item"
      }
    }
  };

  const result = run(incoming);

  // Should have error
  assert(result.error, "error block must be present for invalid policy number");
  assert.equal(result.error.stage, 1, "error stage must be 1");

  // Should NOT have stage1 block or should not advance
  if (result.stage1) {
    // If stage1 exists, make sure it doesn't advance beyond stage 1
    assert.equal(result.meta.currentStage, 1, "currentStage must not advance for invalid policy");
  }
});

// Criterion 4b: Invalid incident date (in future) → not created with error
test("[T1-REQ-001] Gegeben Meldung mit Schadentag in der Zukunft, wenn verarbeitet, dann wird sie nicht angelegt", async () => {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const futureDate = tomorrow.toISOString().split("T")[0];

  const incoming: Claim = {
    claimId: "SCH-2026-99998",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-10T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-10T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: futureDate,
        description: "Damage that hasn't happened yet",
        claimantName: "Test Claimant",
        claimantContact: "test@example.org",
        claimedAmount: "1000 €",
        damagedItem: "Test item"
      }
    }
  };

  const result = run(incoming);

  // Should have error
  assert(result.error, "error block must be present for future incident date");
  assert.equal(result.error.stage, 1, "error stage must be 1");

  // Should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage must not advance");
});

// Criterion 4c: Invalid incident date (after report date) → not created with error
test("[T1-REQ-001] Gegeben Meldung mit Schadentag nach dem Meldungstag, wenn verarbeitet, dann wird sie nicht angelegt", async () => {
  const incoming: Claim = {
    claimId: "SCH-2026-99997",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-10T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-10T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "2026-11-11",
        description: "Damage reported before it happened",
        claimantName: "Test Claimant",
        claimantContact: "test@example.org",
        claimedAmount: "1000 €",
        damagedItem: "Test item"
      }
    }
  };

  const result = run(incoming);

  // Should have error
  assert(result.error, "error block must be present for incident date after report date");
  assert.equal(result.error.stage, 1, "error stage must be 1");

  // Should not advance
  assert.equal(result.meta.currentStage, 1, "currentStage must not advance");
});

// Criterion 1c: Test that policy number formatting is corrected
test("[T1-REQ-001] Gegeben Meldung mit Scheinnummer ohne Bindestrich und Kleinbuchstaben, dann wird sie korrigiert", async () => {
  const incoming: Claim = {
    claimId: "SCH-2026-99996",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:00:00Z",
      currentStage: 1
    },
    trace: [],
    report: {
      receivedAt: "2026-11-05T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "2026-11-01",
        description: "Test claim for policy number formatting",
        claimantName: "Test Person",
        claimantContact: "test@example.org",
        claimedAmount: "1000 €",
        damagedItem: "Test item"
      }
    }
  };

  const result = run(incoming);

  // Should process successfully
  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.policyNumber, "GH-4711023", "policy number must be corrected to GH-4711023");
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");
});
