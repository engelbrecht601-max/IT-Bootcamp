import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

test("[T2-REQ-001] Vertrag aktiv am Schadentag, Drittschaden Dachziegel auf Auto, dann gedeckt mit Selbstbehalt 250", () => {
  // Input: Standardfall from fixtures/1-2 - contract GH-4711023 (since 2019-03-01),
  // incident 2026-11-01, roof tile falls on neighbor's car (third-party property damage)
  const inputClaim: Claim = {
    claimId: "SCH-2026-00101",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-03T08:12:00Z",
      currentStage: 2,
      testCase: "Standardfall"
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-03T08:40:00Z",
        action: "erfasst",
        note: "Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor."
      }
    ],
    report: {
      receivedAt: "2026-11-03T08:12:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description:
          "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
        claimantName: "Jonas Albers",
        claimantContact: "jonas.albers@example.org",
        claimedAmount: "2.340 €",
        costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
        damagedItem: "Auto, Baujahr 2021"
      }
    },
    stage1: {
      completedAt: "2026-11-03T08:40:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-03T08:12:00Z",
      damageType: "Sachschaden",
      description:
        "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
      claimant: {
        name: "Jonas Albers",
        contact: "jonas.albers@example.org"
      },
      claimedAmount: 2340.0,
      costEstimate: 2340.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 5,
        label: "Auto"
      }
    }
  };

  const result = run(inputClaim);

  // Verify coverage decision
  assert.strictEqual(result.stage2?.coverageDecision, "gedeckt", "Coverage decision should be 'gedeckt'");

  // Verify deductible
  assert.strictEqual(result.stage2?.deductible, 250, "Deductible should be 250 from the contract");

  // Verify reasoning is provided
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "Reasoning should be provided for the coverage decision"
  );

  // Verify completedAt is set
  assert.ok(result.stage2?.completedAt, "completedAt should be set");

  // Verify trace has been updated with new entry
  assert.ok(result.trace.length > inputClaim.trace.length, "Trace should have a new entry");
  const lastTraceEntry = result.trace[result.trace.length - 1];
  assert.strictEqual(lastTraceEntry.stage, 2, "Last trace entry should be from stage 2");
  assert.strictEqual(lastTraceEntry.action, "geprüft", "Last trace entry action should be 'geprüft'");

  // Verify currentStage has been advanced
  assert.strictEqual(result.meta.currentStage, 3, "currentStage should be advanced to 3");
});

test("[T2-REQ-001] Modifizierter Fall: Vertrag abgelaufen, dann nicht gedeckt", () => {
  // Modified case: use an expired contract (GH-4700001, ended 2023-12-31)
  // but claim for damage on 2026-11-01, which is after the contract end date
  const inputClaim: Claim = {
    claimId: "SCH-2026-00104",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:00:00Z",
      currentStage: 2
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T09:30:00Z",
        action: "erfasst",
        note: "Vertrag nicht mehr aktiv."
      }
    ],
    stage1: {
      completedAt: "2026-11-05T09:30:00Z",
      policyNumber: "GH-4700001",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-05T09:00:00Z",
      damageType: "Sachschaden",
      description: "Ein Dachziegel fällt auf das Auto eines Nachbarn.",
      claimant: {
        name: "Test Claimant"
      },
      claimedAmount: 1500.0
    }
  };

  const result = run(inputClaim);

  // Verify coverage decision is "nicht gedeckt"
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' for expired contract"
  );

  // Verify reasoning mentions contract expiration
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "Reasoning should explain why coverage is denied"
  );

  // Verify trace entry exists
  assert.ok(result.trace.length > inputClaim.trace.length, "Trace should have a new entry");
  const lastTraceEntry = result.trace[result.trace.length - 1];
  assert.strictEqual(lastTraceEntry.stage, 2, "Last trace entry should be from stage 2");
  assert.strictEqual(lastTraceEntry.action, "geprüft", "Last trace entry action should be 'geprüft'");
});

test("[T2-REQ-002] Gegeben Schaden 2025-12-19 mit Spätmeldung am 2026-11-04 (elf Monate), Vertrag GH-4711587 mit Winterdienst-Obliegenheit, dann unter Vorbehalt mit Hinweis", () => {
  // Requirement T2-REQ-002: given damage on 2025-12-19, contract GH-4711587 (since 2021-01-15, running),
  // when notification arrives on 2026-11-04 (about 11 months later),
  // then decide "unter Vorbehalt" with reasoning for breach of duty (Obliegenheitsverletzung),
  // pass deductible 250 € and hint about winter service.
  const inputClaim: Claim = {
    claimId: "SCH-2026-00102",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-04T14:05:00Z",
      currentStage: 2,
      testCase: "Grenzfall"
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-04T14:30:00Z",
        action: "erfasst",
        note: "Spätmeldung: rund elf Monate nach dem Schaden. Forderungshöhe noch unbekannt."
      }
    ],
    stage1: {
      completedAt: "2026-11-04T14:30:00Z",
      policyNumber: "GH-4711587",
      incidentDate: "2025-12-19",
      reportedAt: "2026-11-04T14:05:00Z",
      damageType: "Personenschaden",
      description:
        "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen. Der Winterdienst war laut Mietvertrag an die Mieter im Erdgeschoss übertragen. Der Anwalt des Zustellers meldet sich erst jetzt.",
      claimant: {
        name: "Emre Yıldız",
        contact: "Kanzlei Vogt, kanzlei.vogt@example.org"
      },
      injury: "Handgelenk gebrochen"
    }
  };

  const result = run(inputClaim);

  // Verify coverage decision is "unter Vorbehalt" for a late claim (11 months)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "Coverage decision for late claim (11 months) should be 'unter Vorbehalt'"
  );

  // Verify deductible is set to 250 from contract GH-4711587
  assert.strictEqual(result.stage2?.deductible, 250, "Deductible should be 250 from contract GH-4711587");

  // Verify reasoning explains late reporting / breach of duty (Obliegenheitsverletzung)
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "Reasoning should explain the Obliegenheitsverletzung and late reporting"
  );
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.toLowerCase().includes("obliegenheit"),
    "Reasoning should mention 'Obliegenheitsverletzung' or related concept"
  );

  // Verify hint about winter service is passed to assessment stage
  assert.ok(result.stage2?.hints && Array.isArray(result.stage2.hints), "Hints should be an array");
  assert.ok(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should provide at least one hint about winter service responsibility"
  );
  assert.ok(
    result.stage2?.hints && result.stage2.hints.some(h => h.toLowerCase().includes("winterdienst")),
    "Hints should mention 'Winterdienst' (winter service)"
  );

  // Verify completedAt is set
  assert.ok(result.stage2?.completedAt, "completedAt should be set");

  // Verify trace has been updated
  assert.ok(result.trace.length > inputClaim.trace.length, "Trace should have a new entry");
  const lastTraceEntry = result.trace[result.trace.length - 1];
  assert.strictEqual(lastTraceEntry.stage, 2, "Last trace entry should be from stage 2");
  assert.strictEqual(lastTraceEntry.action, "geprüft", "Last trace entry action should be 'geprüft'");

  // Verify currentStage has been advanced
  assert.strictEqual(result.meta.currentStage, 3, "currentStage should be advanced to 3");
});

test("[T2-REQ-002] Modifizierter Fall: Schaden am 2026-07-15, Meldung am 2026-11-15 (vier Monate später), Drittschaden, dann unter Vorbehalt", () => {
  // Modified case to verify late report detection works with different dates (not hardcoded fixture values)
  // Incident 2026-07-15, reported 2026-11-15 (about 4 months = 123 days > 60 day threshold)
  // Contract GH-4711023 (deductible 250), third-party damage to verify late report takes precedence
  const inputClaim: Claim = {
    claimId: "SCH-2026-00105",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-15T10:00:00Z",
      currentStage: 2
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-15T10:30:00Z",
        action: "erfasst",
        note: "Spätmeldung: vier Monate nach dem Schaden."
      }
    ],
    stage1: {
      completedAt: "2026-11-15T10:30:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-07-15",
      reportedAt: "2026-11-15T10:00:00Z",
      damageType: "Sachschaden",
      description: "Nachbar hat sein Auto beim Parken beim Wenden beschädigt, Meldung verzögert sich durch Urlaubszeit.",
      claimant: {
        name: "Test Person"
      },
      claimedAmount: 1500.0
    }
  };

  const result = run(inputClaim);

  // Verify coverage decision is "unter Vorbehalt" for late report (> 60 days)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "Coverage decision for late claim (4 months = 123 days) should be 'unter Vorbehalt'"
  );

  // Verify deductible is still provided despite late report
  assert.strictEqual(result.stage2?.deductible, 250, "Deductible should be 250 from contract GH-4711023");

  // Verify reasoning explains the late reporting / Obliegenheitsverletzung
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "Reasoning should explain the late reporting"
  );
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.toLowerCase().includes("monat") ||
    result.stage2?.reasoning?.toLowerCase().includes("spät"),
    "Reasoning should reference late reporting / Spätmeldung"
  );

  // Verify completedAt is set
  assert.ok(result.stage2?.completedAt, "completedAt should be set");

  // Verify trace has been updated
  assert.ok(result.trace.length > inputClaim.trace.length, "Trace should have a new entry");
  const lastTraceEntry = result.trace[result.trace.length - 1];
  assert.strictEqual(lastTraceEntry.stage, 2, "Last trace entry should be from stage 2");
  assert.strictEqual(lastTraceEntry.action, "geprüft", "Last trace entry action should be 'geprüft'");

  // Verify currentStage advancement
  assert.strictEqual(result.meta.currentStage, 3, "currentStage should be advanced to 3");
});

test("[T2-REQ-001] Late claim mit möglicher Obliegenheitsverletzung, dann unter Vorbehalt", () => {
  // Edge case: late claim (11 months after incident) - Grenzfall from fixtures
  // This should result in "unter Vorbehalt" with a note about late reporting
  const inputClaim: Claim = {
    claimId: "SCH-2026-00102",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-04T14:05:00Z",
      currentStage: 2,
      testCase: "Grenzfall"
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-04T14:30:00Z",
        action: "erfasst",
        note: "Spätmeldung: rund elf Monate nach dem Schaden. Forderungshöhe noch unbekannt."
      }
    ],
    stage1: {
      completedAt: "2026-11-04T14:30:00Z",
      policyNumber: "GH-4711587",
      incidentDate: "2025-12-19",
      reportedAt: "2026-11-04T14:05:00Z",
      damageType: "Personenschaden",
      description:
        "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen. Der Winterdienst war laut Mietvertrag an die Mieter im Erdgeschoss übertragen. Der Anwalt des Zustellers meldet sich erst jetzt.",
      claimant: {
        name: "Emre Yıldız",
        contact: "Kanzlei Vogt, kanzlei.vogt@example.org"
      },
      injury: "Handgelenk gebrochen"
    }
  };

  const result = run(inputClaim);

  // For a late claim, coverage decision should be either "unter Vorbehalt" or "nicht gedeckt"
  // depending on the exact policy and rules
  assert.ok(
    result.stage2?.coverageDecision === "unter Vorbehalt" || result.stage2?.coverageDecision === "nicht gedeckt",
    "Coverage decision for late claim should be 'unter Vorbehalt' or 'nicht gedeckt'"
  );

  // Verify reasoning explains the issue
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "Reasoning should explain the late reporting or coverage issue"
  );

  // Verify deductible is set if covered
  if (result.stage2?.coverageDecision !== "nicht gedeckt") {
    assert.ok(result.stage2?.deductible !== undefined, "Deductible should be set when coverage is not fully denied");
  }
});
