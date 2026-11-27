import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to create a claim with report data
function createClaimWithReport(
  claimId: string,
  reportedAt: string,
  answers: Record<string, string>
): Claim {
  return {
    claimId,
    meta: {
      contractVersion: "1.1.0",
      createdAt: reportedAt,
      currentStage: 1,
    },
    trace: [],
    report: {
      receivedAt: reportedAt,
      channel: "Formular",
      answers,
    },
  };
}

// T1-REQ-004 Criterion 1: Phone number is captured in stage1.claimant.contact
test("[T1-REQ-004] Kriterium 1: Telefonnummer erfasst", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00101-PHONE",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
      claimantName: "Jonas Albers",
      claimantContact: "+49 30 12345678",
      damagedItem: "Auto, Baujahr 2021",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Check that contact is captured exactly as provided
  assert.equal(result.stage1.claimant.contact, "+49 30 12345678", "phone number must be captured in stage1.claimant.contact");
});

// T1-REQ-004 Criterion 2: Email address is captured in stage1.claimant.contact
test("[T1-REQ-004] Kriterium 2: E-Mail-Adresse erfasst", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00101-EMAIL",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
      claimantName: "Jonas Albers",
      claimantContact: "jonas.albers@example.org",
      damagedItem: "Auto, Baujahr 2021",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Check that email is captured exactly as provided
  assert.equal(result.stage1.claimant.contact, "jonas.albers@example.org", "email must be captured in stage1.claimant.contact");
});

// T1-REQ-004 Criterion 3: Without phone or email, process is still created with "Rückruf nicht möglich" note
test("[T1-REQ-004] Kriterium 3: Ohne Kontakt - Rückruf nicht möglich", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00101-NO-CONTACT",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
      claimantName: "Jonas Albers",
      damagedItem: "Auto, Baujahr 2021",
    }
  );

  const result = run(claim);

  // Should create stage1 block (process still completed)
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Check that contact field is not present
  assert(!result.stage1.claimant.contact, "contact must not be present when not provided");

  // Check that trace has a note about no callback possible
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage must be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be erfasst");
  assert(result.trace[0].note, "trace must have a note");
  assert(result.trace[0].note.includes("Rückruf nicht möglich"), "note must contain 'Rückruf nicht möglich'");
});

// Additional test: Modified claim without contact to verify logic works with different data (not tied to fixture)
test("[T1-REQ-004] Kriterium 1b: Unterschiedliche Telefonnummer - erfasst", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST-PHONE",
    "2026-11-04T10:00:00Z",
    {
      policyNumber: "GH-4711587",
      incidentDate: "2.11.2026",
      description: "Wasserschaden",
      claimantName: "Emre Yıldız",
      claimantContact: "030-9876543",
      damagedItem: "Küche, 7 Jahre alt",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Check that contact is captured
  assert.equal(result.stage1.claimant.contact, "030-9876543", "different phone number must be captured correctly");
});
