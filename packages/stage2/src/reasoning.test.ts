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

test("[T2-REQ-004] Standardfall mit gedecktem Schaden, dann reasoning mit nachvollziehbarer Erklärung", () => {
  const claim = standardfall;
  const result = run(claim);

  // Check that reasoning exists and is a string
  const reasoning = (result.stage2 as any)?.reasoning;
  assert(
    reasoning && typeof reasoning === "string" && reasoning.length > 0,
    "reasoning should be a non-empty string for covered claim"
  );

  // Check that reasoning explains why the damage is covered
  // Should mention something about contract existing or typical damage
  const reasoningLower = reasoning.toLowerCase();
  assert(
    reasoningLower.includes("vertrag") ||
    reasoningLower.includes("gedeckt") ||
    reasoningLower.includes("gebäudehaftpflicht") ||
    reasoningLower.includes("dritter") ||
    reasoningLower.includes("schaden"),
    "reasoning should contain explanation of coverage decision for standard case"
  );
});

test("[T2-REQ-004] Ablehnungsfall mit Eigenschaden, dann reasoning mit Erklärung der Ablehnung", () => {
  const claim = ablehnungskandidat;
  const result = run(claim);

  // Check that reasoning exists and is a string
  const reasoning = (result.stage2 as any)?.reasoning;
  assert(
    reasoning && typeof reasoning === "string" && reasoning.length > 0,
    "reasoning should be a non-empty string for rejection case"
  );

  // Check that reasoning explains why it's not covered
  // Should mention something about own damage, self-use, or property holder
  const reasoningLower = reasoning.toLowerCase();
  assert(
    reasoningLower.includes("eigenschaden") ||
    reasoningLower.includes("selbst") ||
    reasoningLower.includes("versicherungsnehmer") ||
    reasoningLower.includes("hausverwaltung") ||
    reasoningLower.includes("nicht gedeckt") ||
    reasoningLower.includes("dritter"),
    "reasoning should contain explanation of rejection for own damage case"
  );
});

test("[T2-REQ-004] Grenzfall mit Spätmeldung, dann reasoning mit Hinweis auf Vorbehalt-Grund", () => {
  const claim = grenzfall;
  const result = run(claim);

  // Check that reasoning exists and is a string
  const reasoning = (result.stage2 as any)?.reasoning;
  assert(
    reasoning && typeof reasoning === "string" && reasoning.length > 0,
    "reasoning should be a non-empty string for conditional coverage case"
  );

  // Check that reasoning mentions late reporting
  // Should mention something about timing, 6 months, late, spätmeldung
  const reasoningLower = reasoning.toLowerCase();
  assert(
    reasoningLower.includes("spät") ||
    reasoningLower.includes("monate") ||
    reasoningLower.includes("gemeldet") ||
    reasoningLower.includes("später") ||
    reasoningLower.includes("vorbehalt") ||
    reasoningLower.includes("pflicht"),
    "reasoning should contain mention of late reporting or conditional coverage reason"
  );
});

test("[T2-REQ-004] Modifizierte Akte mit anderem Vertrag und gedecktem Schaden, dann reasoning aktualisiert", () => {
  // Create modified claim with different contract number and damage description
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00110",
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4711587", // Different contract
      incidentDate: "2026-10-15",
      reportedAt: "2026-10-20T09:00:00Z", // Within 6 months
      damageType: "Sachschaden",
      description: "Ziegel von Dach gefallen und hat Dachrinne des Nachbarhauses beschädigt.",
      claimant: {
        name: "Karl Müller",
        contact: "karl.mueller@example.org",
      },
      claimedAmount: 1500,
      costEstimate: 1500,
      damagedItem: {
        kind: "Gebäudeteile",
        ageYears: 20,
        label: "Dachrinne",
      },
    },
  };

  const result = run(modifiedClaim);

  // Check that reasoning exists
  const reasoning = (result.stage2 as any)?.reasoning;
  assert(
    reasoning && typeof reasoning === "string" && reasoning.length > 0,
    "reasoning should be a non-empty string for modified claim"
  );

  // The decision should be gedeckt
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "Coverage decision should be 'gedeckt' for timely reported third-party damage"
  );

  // Check that reasoning mentions contract or coverage
  const reasoningLower = reasoning.toLowerCase();
  assert(
    reasoningLower.includes("vertrag") ||
    reasoningLower.includes("gedeckt") ||
    reasoningLower.includes("gebäudehaftpflicht") ||
    reasoningLower.includes("dritter") ||
    reasoningLower.includes("schaden"),
    "reasoning should explain why this modified case is covered"
  );
});

test("[T2-REQ-004] Modifizierte Akte mit Eigenschaden-Merkmal, dann reasoning mit Ablehnung-Grund", () => {
  // Create modified claim with self-use indicators but different description
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00111",
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4712390",
      incidentDate: "2026-11-10",
      reportedAt: "2026-11-15T10:00:00Z",
      damageType: "Sachschaden",
      description: "Wasserschaden in der vom Versicherungsnehmer selbst bewohnten Dachgeschosswohnung durch Dachleck.",
      claimant: {
        name: "Maria Weber",
        contact: "maria.weber@example.org",
      },
      claimedAmount: 5000,
      costEstimate: 5000,
      damagedItem: {
        kind: "Räume",
        ageYears: 50,
        label: "Dachgeschosswohnung",
      },
    },
  };

  const result = run(modifiedClaim);

  // Check that reasoning exists
  const reasoning = (result.stage2 as any)?.reasoning;
  assert(
    reasoning && typeof reasoning === "string" && reasoning.length > 0,
    "reasoning should be a non-empty string for self-use damage case"
  );

  // The decision should be nicht gedeckt
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "nicht gedeckt",
    "Coverage decision should be 'nicht gedeckt' for self-use damage"
  );

  // Check that reasoning explains the rejection
  const reasoningLower = reasoning.toLowerCase();
  assert(
    reasoningLower.includes("eigenschaden") ||
    reasoningLower.includes("selbst") ||
    reasoningLower.includes("versicherungsnehmer") ||
    reasoningLower.includes("dritter") ||
    reasoningLower.includes("nicht gedeckt"),
    "reasoning should explain rejection for self-use damage case"
  );
});

test("[T2-REQ-004] Modifizierte Akte mit Spätmeldung und anderem Schaden-Datum, dann reasoning mit Vorbehalt-Grund", () => {
  // Create modified claim with late reporting but different dates
  const modifiedClaim: Claim = {
    ...standardfall,
    claimId: "SCH-2026-00112",
    report: {
      ...standardfall.report,
      receivedAt: "2026-11-20T14:00:00Z",
    },
    stage1: {
      ...standardfall.stage1,
      policyNumber: "GH-4711587",
      incidentDate: "2026-05-15", // ~6 months before 2026-11-20
      reportedAt: "2026-11-20T14:00:00Z",
      damageType: "Sachschaden",
      description: "Sturm hat Dachziegel beschädigt und auf Nachbargrundstück fallen lassen.",
      claimant: {
        name: "Petra Fischer",
        contact: "petra.fischer@example.org",
      },
    },
  };

  const result = run(modifiedClaim);

  // Check that reasoning exists
  const reasoning = (result.stage2 as any)?.reasoning;
  assert(
    reasoning && typeof reasoning === "string" && reasoning.length > 0,
    "reasoning should be a non-empty string for late report case"
  );

  // The decision should be unter Vorbehalt
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "unter Vorbehalt",
    "Coverage decision should be 'unter Vorbehalt' for late reported claim"
  );

  // Check that reasoning mentions late reporting or conditional coverage
  const reasoningLower = reasoning.toLowerCase();
  assert(
    reasoningLower.includes("spät") ||
    reasoningLower.includes("monate") ||
    reasoningLower.includes("gemeldet") ||
    reasoningLower.includes("später") ||
    reasoningLower.includes("vorbehalt"),
    "reasoning should explain conditional coverage due to late reporting"
  );
});
