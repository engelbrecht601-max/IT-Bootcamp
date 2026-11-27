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

test("[T2-REQ-003] Gegeben Eigentumsschaden in eigener Einliegerwohnung (GH-4712390, Rohrbruch), dann nicht gedeckt mit Hinweis", () => {
  // Use ablehnungskandidat fixture which contains property damage to owner's own apartment
  const claim = ablehnungskandidat;
  const result = run(claim);

  // Check that coverage decision is "nicht gedeckt" for property damage
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' for damage to insured's own property"
  );

  // Should not have deductible for denied coverage
  assert.strictEqual(
    result.stage2?.deductible,
    undefined,
    "Deductible should not be provided for property damage claim"
  );

  // Should have hints containing "Eigentumsschaden am Gebäude des Versicherungsnehmers"
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints array for property damage"
  );
  assert(
    result.stage2?.hints?.some((hint: string) => hint.includes("Eigentumsschaden am Gebäude des Versicherungsnehmers")),
    "Hints should contain 'Eigentumsschaden am Gebäude des Versicherungsnehmers'"
  );

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2 with action 'geprüft'");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3 after coverage check");
});

test("[T2-REQ-003] Gegeben Eigentumsschaden mit modifizierter Akte (anderes Datum, eigentumsgemarkter Schaden), dann nicht gedeckt mit Hinweis", () => {
  // Create a modified claim with damage to owner's property but different details
  // Using same contract GH-4712390 but with different incident date and description
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-00107",
    report: {
      ...ablehnungskandidat.report,
      receivedAt: "2026-11-20T11:00:00Z",
      answers: {
        ...ablehnungskandidat.report?.answers,
        incidentDate: "15.10.2026",
        description: "Leitungsschaden im Erdgeschoss. Wasser hat die Einbauküche des Eigentümers beschädigt.",
      },
    },
    stage1: {
      ...ablehnungskandidat.stage1,
      reportedAt: "2026-11-20T11:00:00Z",
      incidentDate: "2026-10-15",
      description: "Leitungsschaden im Erdgeschoss. Wasser hat die Einbauküche des Eigentümers beschädigt.",
    },
  };

  const result = run(modifiedClaim);

  // For property damage to owner's own property, should not be covered
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' for property damage with 'Eigentümer' in description"
  );

  // Should not have deductible
  assert.strictEqual(
    result.stage2?.deductible,
    undefined,
    "Deductible should not be provided for property damage"
  );

  // Should have hints containing "Eigentumsschaden am Gebäude des Versicherungsnehmers"
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints array for property damage"
  );
  assert(
    result.stage2?.hints?.some((hint: string) => hint.includes("Eigentumsschaden am Gebäude des Versicherungsnehmers")),
    "Hints should contain 'Eigentumsschaden am Gebäude des Versicherungsnehmers'"
  );

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Gegeben Schaden in vermieteter Wohnung, gemeldet von Mieter, dann gedeckt ohne Eigentumsschaden-Hinweis", () => {
  // Criterion 3: Damage in rented apartment reported by tenant -> should be covered
  // Schaden in Mieterwohnung (nicht des Versicherungsnehmers selbst, sondern eines Mieters)
  const tenantReportedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00110",
    report: {
      ...standardfall.report,
      receivedAt: "2026-11-15T09:00:00Z",
      answers: {
        ...standardfall.report?.answers,
        policyNumber: "GH-4711587",
        claimantName: "Maria Schmidt",
        claimantContact: "maria.schmidt@example.org",
        incidentDate: "10.11.2026",
        description: "Wasserschaden in meiner Mieterwohnung durch einen Rohrbruch. Die Mieter haften nicht für den Schaden. Küche und Parkett beschädigt.",
      },
    },
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4711587",
      incidentDate: "2026-11-10",
      reportedAt: "2026-11-15T09:00:00Z",
      damageType: "Sachschaden",
      description: "Wasserschaden in meiner Mieterwohnung durch einen Rohrbruch. Die Mieter haften nicht für den Schaden. Küche und Parkett beschädigt.",
      claimant: {
        name: "Maria Schmidt",
        contact: "maria.schmidt@example.org",
      },
    },
  };

  const result = run(tenantReportedClaim);

  // For damage in rented apartment reported by tenant, should be covered (third-party liability)
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for damage in rented apartment reported by tenant"
  );

  // Should have deductible for covered claim
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be provided for covered claim"
  );

  // Should NOT have Eigentumsschaden hint
  const hasEigentumsschadenHint = result.stage2?.hints?.some((hint: string) => hint.includes("Eigentumsschaden"));
  assert(
    !hasEigentumsschadenHint,
    "Hints should NOT contain 'Eigentumsschaden' for damage in rented apartment"
  );

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Gegeben Schaden am Treppenhaus, gemeldet von Hausverwaltung, dann nicht gedeckt mit Eigentumsschaden-Hinweis", () => {
  // Criterion 4: Damage to common property (stairwell) reported by property manager -> not covered
  // Schaden am Treppenhaus (Gemeinschaftseigentum des Versicherungsnehmers als Eigentümer)
  const propertyManagerStairwellClaim: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-00111",
    report: {
      ...ablehnungskandidat.report,
      receivedAt: "2026-11-25T10:00:00Z",
      answers: {
        ...ablehnungskandidat.report?.answers,
        policyNumber: "GH-4711587",
        claimantName: "Hausverwaltung Kramer & Söhne GbR",
        claimantContact: "info@kramer-soehne.example.org",
        incidentDate: "22.11.2026",
        description: "Schaden am Treppenhaus: Ein Kratzer in der Handlauf wurde beschädigt bei der Reinigung. Die Reparatur wird fällig.",
      },
    },
    stage1: {
      ...ablehnungskandidat.stage1,
      policyNumber: "GH-4711587",
      incidentDate: "2026-11-22",
      reportedAt: "2026-11-25T10:00:00Z",
      damageType: "Sachschaden",
      description: "Schaden am Treppenhaus: Ein Kratzer in der Handlauf wurde beschädigt bei der Reinigung. Die Reparatur wird fällig.",
      claimant: {
        name: "Hausverwaltung Kramer & Söhne GbR",
        contact: "info@kramer-soehne.example.org",
      },
    },
  };

  const result = run(propertyManagerStairwellClaim);

  // For damage to building's common property reported by property manager, should not be covered
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' for damage to insured's own building (stairwell)"
  );

  // Should NOT have deductible for denied coverage
  assert.strictEqual(
    result.stage2?.deductible,
    undefined,
    "Deductible should not be provided for property damage claim"
  );

  // Should have Eigentumsschaden hint
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints array for property damage"
  );
  assert(
    result.stage2?.hints?.some((hint: string) => hint.includes("Eigentumsschaden")),
    "Hints should contain 'Eigentumsschaden' for damage to insured's own property"
  );

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});
