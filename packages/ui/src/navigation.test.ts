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

test("[T5-REQ-006] Ablehnungsfall zeigt Button für nächsten abgelehnten Fall", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");
  const html = run(claim);

  // Check that the rejection button is present (looking for "Nächster abgelehnter Fall" or similar variants)
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]|next\s+rejected/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    'Button "Nächster abgelehnter Fall" or similar must be shown on rejected case'
  );

  // Additionally verify this is indeed a rejected case
  assert.match(html, /Ablehnung|Abgelehnt!/);
});

test("[T5-REQ-006] Modifizierter Ablehnungsfall mit anderem Namen zeigt Navigationsbuttonwith updated claim ID", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create a modified claim with different claimant and claim ID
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
  assert.match(html, /SCH-2026-00500/);

  // Verify the modified claimant name is shown
  assert.match(html, /Meier\s+&\s+Partner\s+GmbH/);

  // Verify navigation button is still present on modified rejected case
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]|next\s+rejected/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    'Navigation button must be present on modified rejected case'
  );

  // Verify that the original claimant name is NOT shown
  assert.doesNotMatch(
    html,
    /Hausverwaltung\s+Kramer/,
    "Original claimant name should not be shown"
  );
});

test("[T5-REQ-006] Standardfall zeigt keinen Navigations-Button für abgelehnte Fälle", () => {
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

test("[T5-REQ-006] Ablehnungsfall zeigt Navigationsbuttonwith Ablehnungsgrund zusammen", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");
  const html = run(claim);

  // Verify that the rejection button is present
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    'Navigation button must be present on rejected case'
  );

  // Verify that the rejection reason is also displayed (for criterion 2: "sehe dort ebenfalls den Ablehnungsgrund")
  assert.match(
    html,
    /Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung/,
    "Rejection reason must be displayed on rejected case with navigation button"
  );
});
