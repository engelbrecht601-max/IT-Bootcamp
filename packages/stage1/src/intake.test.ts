import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to create a claim with report data
function createClaimWithReport(answers: Record<string, string>): Claim {
  return {
    claimId: "SCH-2026-TEST01",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-27T10:00:00Z",
      currentStage: 1,
    },
    trace: [],
    report: {
      receivedAt: "2026-11-27T10:00:00Z",
      channel: "Formular",
      answers,
    },
  };
}

test("[T1-REQ-001] Alle fünf Pflichtangaben vorhanden, Vorgang wird angelegt", async () => {
  const claim = createClaimWithReport({
    policyNumber: "GH 4711023",
    claimantName: "Jonas Albers",
    incidentDate: "1.11.2026",
    description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
    damageType: "Sachschaden",
  });

  const result = run(claim);

  // Verify stage1 is populated
  assert(result.stage1, "stage1 block should exist");
  assert(result.stage1.completedAt, "completedAt should be set");
  assert.equal(result.stage1.policyNumber, "GH-4711023", "policyNumber should be normalized");
  assert.equal(result.stage1.incidentDate, "2026-11-01", "incidentDate should be in ISO format");
  assert.equal(result.stage1.damageType, "Sachschaden", "damageType should be set");
  assert(result.stage1.description, "description should be set");
  assert(result.stage1.claimant, "claimant should exist");
  assert.equal(result.stage1.claimant.name, "Jonas Albers", "claimant name should be set");

  // Verify trace entry
  assert.equal(result.trace.length, 1, "should have one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage should be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action should be erfasst");

  // Verify no error
  assert(!result.error, "should not have error block");

  // Verify currentStage is updated to 2
  assert.equal(result.meta.currentStage, 2, "currentStage should be 2 (Deckungsprüfung)");
});

test("[T1-REQ-001] Fehlende Pflichtangabe, Vorgang wird nicht angelegt", async () => {
  const claim = createClaimWithReport({
    // Missing policyNumber
    claimantName: "Jonas Albers",
    incidentDate: "1.11.2026",
    description: "Bei Sturm hat sich ein Dachziegel gelöst.",
    damageType: "Sachschaden",
  });

  const result = run(claim);

  // Verify error is set
  assert(result.error, "error block should be set");
  assert.equal(result.error.stage, 1, "error stage should be 1");
  assert(result.error.code, "error code should be set");
  assert(result.error.message, "error message should be set");

  // Verify stage1 is not populated or is aborted
  assert(!result.stage1, "stage1 block should not be populated");

  // Verify trace has abgebrochen action
  assert(result.trace.length >= 1, "should have at least one trace entry");
  assert.equal(result.trace[result.trace.length - 1].action, "abgebrochen", "last trace action should be abgebrochen");
});

test("[T1-REQ-001] Pflichtangaben plus optionale Angaben, alle werden erfasst", async () => {
  // Modified fixture with different values to verify it handles various cases
  const claim = createClaimWithReport({
    policyNumber: "GH 4712390",
    claimantName: "Hausverwaltung Kramer & Söhne GbR",
    incidentDate: "28.10.2026",
    description: "Durch einen Rohrbruch im Keller ist Wasser in die Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
    damageType: "Sachschaden",
    claimedAmount: "8.900 €",
    costEstimate: "8.900 € (Angebot Schreinerei)",
    damagedItem: "Einbauküche, Baujahr 2019",
  });

  const result = run(claim);

  // Verify all mandatory fields
  assert(result.stage1, "stage1 block should exist");
  assert.equal(result.stage1.policyNumber, "GH-4712390", "policyNumber should be set");
  assert.equal(result.stage1.damageType, "Sachschaden", "damageType should be set");
  assert.equal(result.stage1.claimant.name, "Hausverwaltung Kramer & Söhne GbR", "claimant name should be set");

  // Verify optional fields are recorded
  assert.equal(result.stage1.claimedAmount, 8900.0, "claimedAmount should be parsed to number");
  assert.equal(result.stage1.costEstimate, 8900.0, "costEstimate should be parsed to number");
  assert(result.stage1.damagedItem, "damagedItem should be set");
  assert(result.stage1.damagedItem.kind, "damagedItem kind should be determined");

  // Verify no error
  assert(!result.error, "should not have error block");

  // Verify trace entry
  assert.equal(result.trace.length, 1, "should have one trace entry");
  assert.equal(result.trace[0].action, "erfasst", "trace action should be erfasst");

  // Verify currentStage is updated
  assert.equal(result.meta.currentStage, 2, "currentStage should be 2");
});
