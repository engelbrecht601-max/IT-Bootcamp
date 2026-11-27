import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to create a claim with report data
function createClaimWithReport(
  claimId: string,
  reportedAt: string,
  incidentDate: string,
  answers?: Record<string, string>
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
      answers: {
        policyNumber: "GH-4711023",
        incidentDate,
        description: "Test case for overdue check",
        claimantName: "Test Person",
        damagedItem: "Test Item", // Required to determine damageType
        ...answers,
      },
    },
  };
}

// T1-REQ-002 Criterion 1: Report on 28.02.2027 German time (deadline day) should NOT be overdue
test("[T1-REQ-002] Kriterium 1: Meldung am Fristablauf (28.02.2027) ist pünktlich", async () => {
  // Incident: 31.08.2026
  // Report: 28.02.2027 23:59:59 CET = 2027-02-28T22:59:59Z (end of deadline day)
  const claim = createClaimWithReport(
    "SCH-2026-00201",
    "2027-02-28T22:59:59Z", // 28.02.2027 23:59:59 CET
    "31.08.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, false, "Report on deadline day should NOT be overdue (isOverdue=false)");
});

// T1-REQ-002 Criterion 2: Report on 01.03.2027 German time (day after deadline) should be overdue
test("[T1-REQ-002] Kriterium 2: Meldung nach Fristablauf (01.03.2027) ist verspätet", async () => {
  // Incident: 31.08.2026
  // Report: 01.03.2027 00:00:00 CET = 2027-02-28T23:00:00Z (start of day after deadline)
  const claim = createClaimWithReport(
    "SCH-2026-00202",
    "2027-02-28T23:00:00Z", // 01.03.2027 00:00:00 CET
    "31.08.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, true, "Report after deadline should be overdue (isOverdue=true)");
});

// T1-REQ-002 Criterion 3: Report at 00:30 UTC on 01.03.2027 (01:30 CET) should be overdue
test("[T1-REQ-002] Kriterium 3: Meldung nach Fristablauf (00:30 UTC am 01.03.2027) ist verspätet", async () => {
  // Incident: 31.08.2026
  // Report: 00:30 UTC on 01.03.2027 = 2027-03-01T00:30:00Z (which is 01:30 CET on 01.03.2027)
  const claim = createClaimWithReport(
    "SCH-2026-00203",
    "2027-03-01T00:30:00Z", // 00:30 UTC on 01.03.2027 = 01:30 CET
    "31.08.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, true, "Report after deadline should be overdue (isOverdue=true)");
});

// Additional test: Verify with a different incident date to ensure the calculation is not hardcoded
test("[T1-REQ-002] Meldung mit anderem Schadentag: 15.05.2026 + 6 Monate = Fristablauf 15.11.2026", async () => {
  // Incident: 15.05.2026
  // Deadline: 15.11.2026 (exactly 6 months later)
  // Report on 15.11.2026 (German time) should NOT be overdue
  // 15.11.2026 23:59:59 CET = 2026-11-15T22:59:59Z
  const claim = createClaimWithReport(
    "SCH-2026-00204",
    "2026-11-15T22:59:59Z", // 15.11.2026 23:59:59 CET
    "15.05.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, false, "Report on different deadline day should NOT be overdue");
});

// Test: Report on 16.11.2026 (day after deadline for 15.05 incident) should be overdue
test("[T1-REQ-002] Meldung nach Fristablauf mit anderem Schadentag: 15.05.2026, Meldung 16.11.2026", async () => {
  // Incident: 15.05.2026
  // Deadline: 15.11.2026
  // Report: 16.11.2026 00:00 CET = 2026-11-15T23:00:00Z (start of day after deadline)
  const claim = createClaimWithReport(
    "SCH-2026-00205",
    "2026-11-15T23:00:00Z", // 16.11.2026 00:00:00 CET
    "15.05.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, true, "Report day after deadline should be overdue");
});

// Edge case: Month-end rule - incident on 31st of a month
test("[T1-REQ-002] Edge Case: Schadentag 31.01.2026 + 6 Monate = 30.07.2026 (Juli hat keinen 31.)", async () => {
  // Incident: 31.01.2026 (January 31)
  // Deadline: 30.07.2026 (July 31 doesn't exist, so last day of July)
  // Report on 30.07.2026 should NOT be overdue
  // 30.07.2026 23:59:59 CEST = 2026-07-30T21:59:59Z (CEST is UTC+2 in summer)
  const claim = createClaimWithReport(
    "SCH-2026-00206",
    "2026-07-30T21:59:59Z", // 30.07.2026 23:59:59 CEST
    "31.01.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, false, "Report on month-end deadline should NOT be overdue");
});

// Edge case: Report well before deadline
test("[T1-REQ-002] Pünktliche Meldung: Schadentag 31.08.2026, Meldung 01.09.2026", async () => {
  // Incident: 31.08.2026
  // Deadline: 28.02.2027
  // Report: 01.09.2026 (very soon after incident, well before deadline)
  // 01.09.2026 00:00:00 CEST = 2026-08-31T22:00:00Z (CEST is UTC+2 in summer)
  const claim = createClaimWithReport(
    "SCH-2026-00207",
    "2026-08-31T22:00:00Z", // 01.09.2026 00:00:00 CEST
    "31.08.2026"
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.isOverdue, false, "Report well before deadline should NOT be overdue");
});
