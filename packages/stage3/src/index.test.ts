import { test, describe } from "node:test";
import assert from "node:assert";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

describe("[T3-REQ-001] Selbstbehalt von Kostenvoranschlag abziehen", () => {
  test("zieht den Selbstbehalt vom Kostenvoranschlag ab", () => {
    const claim: Claim = {
      claimId: "test-001",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 2340,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 2090);
  });

  test("lässt den Betrag nicht unter 0 € fallen", () => {
    const claim: Claim = {
      claimId: "test-002",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 100,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 0);
  });

  test("hängt einen Trace-Eintrag an", () => {
    const claim: Claim = {
      claimId: "test-003",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 1000,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 100,
      },
    };

    const result = run(claim);

    assert(result.trace.length > claim.trace.length);
    assert.strictEqual(result.trace[result.trace.length - 1]?.stage, 3);
    assert.strictEqual(result.trace[result.trace.length - 1]?.action, "bewertet");
  });

  test("setzt currentStage auf 4", () => {
    const claim: Claim = {
      claimId: "test-004",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 500,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 50,
      },
    };

    const result = run(claim);

    assert.strictEqual(result.meta.currentStage, 4);
  });
});
