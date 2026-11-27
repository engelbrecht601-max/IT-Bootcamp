import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixture data
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const fixtureDir = join(__dirname, "../../../fixtures/1-2");
const standardfallRaw = readFileSync(join(fixtureDir, "standardfall.json"), "utf8");
const standardfall = JSON.parse(standardfallRaw) as Claim;
const grenZfallRaw = readFileSync(join(fixtureDir, "grenzfall.json"), "utf8");
const grenzfall = JSON.parse(grenZfallRaw) as Claim;
const ablehnungskandidatRaw = readFileSync(join(fixtureDir, "ablehnungskandidat.json"), "utf8");
const ablehnungskandidat = JSON.parse(ablehnungskandidatRaw) as Claim;

test("[T2-REQ-001] Gegeben Vertrag GH-4711023 mit Schadentag 2026-11-01, dann gedeckt mit Selbstbehalt 250 EUR", () => {
  const claim = standardfall;
  const result = run(claim);

  // Check coverage decision
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for valid claim on covered contract"
  );

  // Check deductible
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be 250 EUR from contract master data"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2 with action 'geprüft'");

  // Should not have error
  assert(!result.error, "Should not have error for valid covered claim");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3 after coverage check");
});

test("[T2-REQ-001] Gegeben abgelaufener Vertrag GH-4700001, dann nicht gedeckt", () => {
  // Create modified claim with expired contract
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00104",
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4700001",
      incidentDate: "2023-12-15", // Date within contract period but contract is expired as of today
    },
  };

  const result = run(modifiedClaim);

  // For an expired contract, should not be covered
  assert(
    result.stage2?.coverageDecision !== "gedeckt",
    "Coverage decision should not be 'gedeckt' for expired contract"
  );

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2), "Should have trace entry for stage 2");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3 after coverage check");
});

test("[T2-REQ-002] Gegeben Spätmeldung 11 Monate nach Schaden (19.12.2025 bis 04.11.2026), dann unter Vorbehalt mit Hinweis", () => {
  // Use grenzfall fixture which represents late reporting case
  const claim = grenzfall;
  const result = run(claim);

  // Check coverage decision is "unter Vorbehalt" for late report
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "Coverage decision should be 'unter Vorbehalt' for report more than 6 months late"
  );

  // Check that hints contains a warning about late report
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints array with entries for late report"
  );

  const lateReportHint = result.stage2?.hints?.some((hint: string) =>
    hint.toLowerCase().includes("spätmeldung") || hint.toLowerCase().includes("spät") || hint.toLowerCase().includes("überschritten")
  );
  assert(
    lateReportHint,
    "Hints should contain a warning about late report (Spätmeldung)"
  );

  // Check deductible is still provided (coverage is conditional, not denied)
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should still be provided for conditional coverage"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2 with action 'geprüft'");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3 after coverage check");
});

test("[T2-REQ-002] Gegeben Spätmeldung 7 Monate später mit modifizierter Akte (anderes Datum), dann unter Vorbehalt", () => {
  // Create a modified claim with 7-month late report (also > 6 months)
  // Using today's date (2026-11-27): incident 2026-04-01, reported 2026-11-15 = ~7.5 months
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00105",
    report: {
      ...standardfall.report,
      receivedAt: "2026-11-15T10:00:00Z",
    },
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4711587", // Use contract from requirement
      incidentDate: "2026-04-01", // ~7.5 months before 2026-11-15
      reportedAt: "2026-11-15T10:00:00Z",
      damageType: "Personenschaden",
      description: "Person hat sich bei Sturz auf glattem Gehweg verletzt.",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
      injury: "Prellungen und Frakturen",
    },
  };

  const result = run(modifiedClaim);

  // Check coverage decision is "unter Vorbehalt" for late report
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "Coverage decision should be 'unter Vorbehalt' for 7-month late report"
  );

  // Check that hints contains a warning about late report
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints array for late report"
  );

  // Current stage should be advanced
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-002] Gegeben Meldung innerhalb von 6 Monaten, dann gedeckt ohne Vorbehalt", () => {
  // Create claim with early report (3 months after incident)
  // incident 2026-08-27, reported 2026-11-27 = ~3 months, within 6-month window
  const earlyClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00106",
    report: {
      ...standardfall.report,
      receivedAt: "2026-11-27T09:00:00Z",
    },
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4711587",
      incidentDate: "2026-08-27",
      reportedAt: "2026-11-27T09:00:00Z",
      damageType: "Sachschaden",
      description: "Dachziegel beschädigt.",
    },
  };

  const result = run(earlyClaim);

  // For early report (within 6 months), should be "gedeckt", not "unter Vorbehalt"
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for report within 6 months"
  );

  // Should NOT have late report warning in hints
  const hasLateReportWarning = result.stage2?.hints?.some((hint: string) =>
    hint.toLowerCase().includes("spätmeldung") || hint.toLowerCase().includes("spät")
  );
  assert(
    !hasLateReportWarning,
    "Should NOT have late report warning for early submission"
  );

  // Current stage should be advanced
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Hausverwaltung als Anspruchsteller (Vertragspartner), dann nicht gedeckt mit Selbstbehalt 250 EUR", () => {
  // Criterion 1: Property manager from contract (GH-4712390) as claimant -> not covered but deductible provided
  const claim = ablehnungskandidat;
  const result = run(claim);

  // Check coverage decision is "nicht gedeckt"
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' when claimant is property manager from contract"
  );

  // Check deductible is 250 (provided despite not covered)
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be 250 EUR from contract even for uncovered property damage"
  );

  // Check hints contains a reason in customer language
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints with reason in customer language"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should advance to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Eigentumsmerkmale im Hergang (selbst genutzte), Dritter als Anspruchsteller, dann nicht gedeckt", () => {
  // Criterion 2: Same file but with third-party claimant and self-use keywords -> not covered
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-00107",
    stage1: {
      ...ablehnungskandidat.stage1,
      claimant: {
        name: "Jonas Albers",
        contact: "jonas.albers@example.org",
      },
    },
  };

  const result = run(modifiedClaim);

  // Check coverage decision is "nicht gedeckt" because description contains self-use indicators
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' when description contains 'selbst genutzte'"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should advance to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Eigentumsmerkmale trotz Personenschaden-Typ, dann nicht gedeckt", () => {
  // Criterion 3: Same file with damageType "Personenschaden" -> damage type does not matter, still not covered
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-00108",
    stage1: {
      ...ablehnungskandidat.stage1,
      damageType: "Personenschaden",
    },
  };

  const result = run(modifiedClaim);

  // Check coverage decision is "nicht gedeckt" (damageType should not change the decision)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' regardless of damageType when description indicates self-use"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should advance to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Standardfall ohne Eigentumsmerkmale, Versicherungsnehmer Dritthaftung, dann gedeckt", () => {
  // Criterion 4: Standard case with third-party damage (neighbor's car) -> covered
  const claim = standardfall;
  const result = run(claim);

  // Check coverage decision is "gedeckt"
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for third-party liability claim"
  );

  // Check deductible is provided
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be provided for covered claim"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should advance to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Fremde Hausverwaltung als Anspruchsteller (Dritter), dann gedeckt", () => {
  // Criterion 5: Standard case with different property manager not in contract -> treated as third party, covered
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00109",
    stage1: {
      ...standardfall.stage1,
      claimant: {
        name: "Hausverwaltung Müller",
        contact: "mueller@example.org",
      },
    },
  };

  const result = run(modifiedClaim);

  // Check coverage decision is "gedeckt" (property manager not from contract, so third party)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for property manager not in contract"
  );

  // Check deductible is provided
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be provided for covered claim"
  );

  // Check trace entry
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should advance to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});
