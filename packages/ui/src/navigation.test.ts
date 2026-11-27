import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Claim } from "./claim.js";
import { run } from "./index.js";

function loadFixture(path: string): Claim {
  const content = readFileSync(resolve(path), "utf-8");
  return JSON.parse(content) as Claim;
}

// T5-REQ-006 Criterion 1: Button text visible for rejected case
test("[T5-REQ-006] Ablehnungsfall zeigt Button 'Nächster abgelehnter Fall'", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");
  const html = run(claim);

  // Check that the rejection button text is present (looking for "Nächster abgelehnter Fall" or similar variants)
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]|next\s+rejected/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    'Button "Nächster abgelehnter Fall" or similar must be shown on rejected case'
  );

  // Verify this is indeed a rejected case
  assert.match(html, /Ablehnung|Abgelehnt!/, "Case must show rejection status");
});

// T5-REQ-006 Criterion 1: Button visible with modified rejected case
test("[T5-REQ-006] Modifizierter Ablehnungsfall zeigt Navigation-Button", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create a modified claim with different claimant and claim ID to verify button appears for any rejected case
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00500",
    stage1: {
      ...claim.stage1,
      claimant: {
        name: "Meier & Partner GmbH",
        contact: "contact@meier.example.org",
      },
      damageType: "Personenschaden",
    },
    stage2: {
      ...claim.stage2,
      reasoning: "Schaden außerhalb des Versicherungsschutzes.",
    },
  };

  const html = run(modifiedClaim);

  // Verify the modified claim ID is shown
  assert.match(html, /SCH-2026-00500/, "Modified claim ID must be shown");

  // Verify the modified claimant name is shown
  assert.match(html, /Meier\s+&\s+Partner\s+GmbH/, "Modified claimant name must be shown");

  // Verify navigation button is still present on modified rejected case
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    'Navigation button must be present on any rejected case'
  );

  // Verify that the original claimant name is NOT shown
  assert.doesNotMatch(
    html,
    /Hausverwaltung\s+Kramer/,
    "Original claimant name should not be shown in modified claim"
  );
});

// T5-REQ-006 Criterion 1: Button NOT visible for standard (non-rejected) case
test("[T5-REQ-006] Standardfall zeigt keinen Navigations-Button", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // For non-rejected cases, the navigation button should not be present
  const hasRejectionNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]/i.test(
    html
  );
  assert.strictEqual(
    hasRejectionNavigationButton,
    false,
    "Navigation button for rejected cases must not appear on standard (non-rejected) cases"
  );
});

/**
 * T5-REQ-006 Criteria 2 & 3: Clarifications needed for the person
 *
 * Criterion 2: "Button der nächsten Akte auf den nächsten abgelehnten Fall in der Liste verweist,
 * dann zeigt ein Klick auf den Button die nächste Akte mit ihrem Ablehnungsgrund"
 *
 * Criterion 3: "Button deaktiviert" (when on last case) / "Button aktiv und clickbar" (when more cases exist)
 *
 * These criteria require the UI to know about multiple rejected cases, but the current run() signature
 * only accepts a single Claim object: run(claim: Claim): string
 *
 * Questions for the person:
 * 1. Should the run() function signature change to accept a list of claims? E.g., run(claim: Claim, allRejectedClaims: Claim[])?
 * 2. Or should the claim object be extended with metadata about the current case's position in a list?
 *    (E.g., nextRejectedClaimId?: string; isLastRejected?: boolean)
 * 3. How should the button's href or onclick handler be generated when it doesn't know about other cases?
 *
 * Once these questions are answered, tests can be written to verify:
 * - The button's href/data attribute points to the next rejected case
 * - The button is disabled (disabled attribute) when isLastRejected is true
 */
