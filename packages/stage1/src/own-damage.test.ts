import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to load incoming claims from akten/eingang
function loadIncoming(filename: string): Claim {
  const path = `./akten/eingang/${filename}.json`;
  const content = readFileSync(path, "utf-8");
  return JSON.parse(content);
}

// Criterion 1: Report from property manager "Hausverwaltung Kramer & Söhne GbR" for policy GH-4712390
// (where policymaker is Heinrich Kramer) is marked as possible own damage
test("[T1-REQ-003] Gegeben Meldung von Hausverwaltung \"Hausverwaltung Kramer & Söhne GbR\" zur Police GH-4712390 (Versicherungsnehmer: Heinrich Kramer), wenn verarbeitet, dann wird als möglicher Eigenschaden markiert", async () => {
  const incoming = loadIncoming("ablehnungskandidat");

  const result = run(incoming);

  // Should process successfully
  assert(result.stage1, "stage1 block must be created");

  // Should advance to next stage
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // Should NOT have error
  assert(!result.error, "no error block should be present");

  // Should be marked as possible own damage
  assert.equal(result.stage1!.isPossibleOwnDamage, true, "isPossibleOwnDamage must be true when property manager reports");

  // Verify claimant is the property manager
  assert.equal((result.stage1!.claimant as any).name, "Hausverwaltung Kramer & Söhne GbR", "claimant must be the property manager");

  // Verify policy number
  assert.equal(result.stage1!.policyNumber, "GH-4712390", "policyNumber must be GH-4712390");

  // Trace should indicate possible own damage
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be 'erfasst'");
  assert(result.trace[0].note && result.trace[0].note.includes("Eigenschaden"), "trace note must mention Eigenschaden");
});

// Criterion 2: Report from policymaker "Heinrich Kramer" for the same policy is marked as possible own damage
test("[T1-REQ-003] Gegeben Meldung von Versicherungsnehmer selbst \"Heinrich Kramer\" zur Police GH-4712390, wenn verarbeitet, dann wird als möglicher Eigenschaden markiert", async () => {
  const incoming = loadIncoming("ablehnungskandidat");

  // Modify to report from policymaker instead of property manager
  if (incoming.report && incoming.report.answers) {
    incoming.report.answers.claimantName = "Heinrich Kramer";
    incoming.report.answers.description = "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt. Der Schaden ist am 28.10.2026 aufgetreten.";
  }

  const result = run(incoming);

  // Should process successfully
  assert(result.stage1, "stage1 block must be created");

  // Should advance to next stage
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // Should NOT have error
  assert(!result.error, "no error block should be present");

  // Should be marked as possible own damage
  assert.equal(result.stage1!.isPossibleOwnDamage, true, "isPossibleOwnDamage must be true when policymaker reports");

  // Verify claimant is the policymaker
  assert.equal((result.stage1!.claimant as any).name, "Heinrich Kramer", "claimant must be the policymaker");

  // Verify policy number
  assert.equal(result.stage1!.policyNumber, "GH-4712390", "policyNumber must be GH-4712390");

  // Trace should indicate possible own damage
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be 'erfasst'");
  assert(result.trace[0].note && result.trace[0].note.includes("Eigenschaden"), "trace note must mention Eigenschaden");
});

// Criterion 3: Report from third party (e.g., lawyer "Emre Yıldız") is NOT marked as own damage
test("[T1-REQ-003] Gegeben Meldung von Dritten wie Anwalt \"Emre Yıldız\" zur Police GH-4712390, wenn verarbeitet, dann wird nicht als Eigenschaden markiert", async () => {
  const incoming = loadIncoming("ablehnungskandidat");

  // Modify to report from third party (lawyer) instead of property manager
  if (incoming.report && incoming.report.answers) {
    incoming.report.answers.claimantName = "Emre Yıldız";
    incoming.report.answers.claimantContact = "Kanzlei Vogt, kanzlei.vogt@example.org";
    incoming.report.answers.description = "Mein Mandant hat einen Schaden durch einen Rohrbruch in seinem versicherten Haus erlitten.";
  }

  const result = run(incoming);

  // Should process successfully
  assert(result.stage1, "stage1 block must be created");

  // Should advance to next stage
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // Should NOT have error
  assert(!result.error, "no error block should be present");

  // Should NOT be marked as own damage
  assert.equal(result.stage1!.isPossibleOwnDamage, false, "isPossibleOwnDamage must be false when third party reports");

  // Verify claimant is the third party
  assert.equal((result.stage1!.claimant as any).name, "Emre Yıldız", "claimant must be the third party");

  // Verify policy number
  assert.equal(result.stage1!.policyNumber, "GH-4712390", "policyNumber must be GH-4712390");

  // Trace should not mention Eigenschaden
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be 'erfasst'");
  if (result.trace[0].note) {
    assert(!result.trace[0].note.includes("Eigenschaden"), "trace note should not mention Eigenschaden for third party");
  }
});
