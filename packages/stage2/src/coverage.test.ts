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

test("[T2-REQ-003] Gegeben Rohrbruch ohne Angabe, wer die Wohnung nutzt, dann nicht gedeckt als Eigentumsschaden mit Hinweis", () => {
  // Create a modified claim with same property damage scenario but WITHOUT mentioning who uses the apartment
  // This tests that property damage is correctly identified even without explicit ownership mention
  const claimNoOwnershipMention: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-00108",
    report: {
      ...ablehnungskandidat.report,
      receivedAt: "2026-11-05T09:47:00Z",
      answers: {
        ...ablehnungskandidat.report?.answers,
        description: "Durch einen Rohrbruch im Keller ist Wasser in die Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
      },
    },
    stage1: {
      ...ablehnungskandidat.stage1,
      description: "Durch einen Rohrbruch im Keller ist Wasser in die Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
    },
  };

  const result = run(claimNoOwnershipMention);

  // Even without mentioning owner, property damage should be "nicht gedeckt"
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' for property damage to insured's own apartment even without explicit ownership mention"
  );

  // Should not have deductible for property damage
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

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});

test("[T2-REQ-003] Gegeben Wasserschaden in Nachbarwohnung, gemeldet vom dortigen Eigentümer, dann gedeckt mit Hinweis", () => {
  // Create a claim for damage to a neighbor's apartment (NOT the insured's property)
  // This should be covered because it's third-party property damage, not property damage to the insured
  const neighborClaimant: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-00109",
    report: {
      ...ablehnungskandidat.report,
      receivedAt: "2026-11-05T10:30:00Z",
      answers: {
        ...ablehnungskandidat.report?.answers,
        claimantName: "Thomas Müller",
        claimantContact: "thomas.mueller@example.org",
        description: "Wasserschaden in der Nachbarwohnung. Der Rohrbruch erfolgte im Gebäude des Versicherungsnehmers, aber das Wasser floss in meine Wohnung. Parkett und Küche sind beschädigt.",
      },
    },
    stage1: {
      ...ablehnungskandidat.stage1,
      description: "Wasserschaden in der Nachbarwohnung. Der Rohrbruch erfolgte im Gebäude des Versicherungsnehmers, aber das Wasser floss in meine Wohnung. Parkett und Küche sind beschädigt.",
      claimant: {
        name: "Thomas Müller",
        contact: "thomas.mueller@example.org",
      },
    },
  };

  const result = run(neighborClaimant);

  // For damage to third-party property (neighbor), should be covered
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for damage to third-party property (neighbor's apartment)"
  );

  // Should have deductible for covered claim
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "Deductible should be provided for covered third-party damage claim"
  );

  // Should have hints containing "kein Eigentumsschaden"
  assert(
    result.stage2?.hints && result.stage2.hints.length > 0,
    "Should have hints array for covered third-party damage"
  );
  assert(
    result.stage2?.hints?.some((hint: string) => hint.includes("kein Eigentumsschaden")),
    "Hints should contain 'kein Eigentumsschaden'"
  );

  // Should have trace entry for stage 2
  assert(result.trace.some((t) => t.stage === 2 && t.action === "geprüft"), "Should have trace entry for stage 2");

  // Current stage should be advanced to stage 3
  assert.strictEqual(result.meta.currentStage, 3, "Current stage should advance to 3");
});
