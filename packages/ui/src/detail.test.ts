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

test("[T5-REQ-003] Ablehnungsfall zeigt Schadennummer, Anspruchsteller, Schadenart und Stage", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");
  const html = run(claim);

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00103/, "Claim ID must be shown");

  // Check that the claimant name is present
  assert.match(
    html,
    /Hausverwaltung\s+Kramer\s+&\s+Söhne\s+GbR/,
    "Claimant name must be shown"
  );

  // Check that damage type (Sachschaden) is present
  assert.match(html, /Sachschaden/, "Damage type must be shown");

  // Check that stage information shows stage 4 (Regulierung)
  assert.match(html, /Regulierung/, "Current stage must be shown");
});

test("[T5-REQ-003] Ablehnungsfall mit Grund zeigt Ablehnung deutlich und groß", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");
  const html = run(claim);

  // Check that the rejection reason is present and prominently displayed
  // The reason from stage2.reasoning should be displayed
  assert.match(
    html,
    /Der\s+Schaden\s+betrifft\s+die\s+vom\s+Versicherungsnehmer\s+selbst\s+genutzte\s+Wohnung/,
    "Rejection reason must be shown"
  );

  // Check that "Abgelehnt!" is prominently displayed for a rejection case
  assert.match(html, /Abgelehnt!/, "Rejection status must be prominently shown");

  // Check that rejection reason is displayed with font-size >= 20px and bold
  // Extract the rejection-reason div
  const rejectionReasonMatch = html.match(
    /<div[^>]*class="rejection-reason"[^>]*style="([^"]*)"[^>]*>/
  );
  assert(
    rejectionReasonMatch,
    "Rejection reason div must have inline styles"
  );

  const styleAttr = rejectionReasonMatch![1];

  // Check for font-size >= 20px
  const fontSizeMatch = styleAttr.match(/font-size:\s*(\d+)px/);
  assert(fontSizeMatch, "Font size must be specified in pixels");
  const fontSize = parseInt(fontSizeMatch![1], 10);
  assert(fontSize >= 20, `Font size must be at least 20px, but is ${fontSize}px`);

  // Check for font-weight: bold or >= 700
  const isBold =
    styleAttr.includes("font-weight: bold") ||
    styleAttr.includes("font-weight: 700") ||
    styleAttr.includes("font-weight:700");
  assert(isBold, "Rejection reason must have bold font weight");
});

test("[T5-REQ-003] Modifizierter Ablehnungsfall mit anderem Namen und Grund", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create a modified claim with different claimant and claim ID
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00500",
    stage1: {
      ...claim.stage1,
      claimant: {
        name: "Anna Schmidt Versicherungsmakler",
        contact: "anna.schmidt@example.org",
      },
      damageType: "Personenschaden",
    },
    stage2: {
      ...claim.stage2,
      reasoning:
        "Blitzschlag von oben führte zu Personenverletzung außerhalb des versicherten Risikos.",
    },
  };

  const html = run(modifiedClaim);

  // Verify the modified claim ID is shown
  assert.match(html, /SCH-2026-00500/, "Modified claim ID must be shown");

  // Verify the modified claimant name is shown
  assert.match(
    html,
    /Anna\s+Schmidt\s+Versicherungsmakler/,
    "Modified claimant name must be shown"
  );

  // Verify the modified damage type is shown
  assert.match(html, /Personenschaden/, "Modified damage type must be shown");

  // Verify the modified rejection reason is shown
  assert.match(
    html,
    /Blitzschlag\s+von\s+oben/,
    "Modified rejection reason must be shown"
  );

  // Verify that the original claimant name is NOT shown
  assert.doesNotMatch(
    html,
    /Hausverwaltung\s+Kramer/,
    "Original claimant name should not be shown"
  );

  // Verify that original reason is NOT shown
  assert.doesNotMatch(
    html,
    /Versicherungsnehmer\s+selbst\s+genutzte/,
    "Original reason should not be shown"
  );

  // Verify that the modified rejection reason is displayed with proper formatting
  // (font-size >= 20px and bold)
  const rejectionReasonMatch = html.match(
    /<div[^>]*class="rejection-reason"[^>]*style="([^"]*)"[^>]*>/
  );
  assert(
    rejectionReasonMatch,
    "Modified rejection reason div must have inline styles"
  );

  const styleAttr = rejectionReasonMatch![1];

  // Check for font-size >= 20px
  const fontSizeMatch = styleAttr.match(/font-size:\s*(\d+)px/);
  assert(fontSizeMatch, "Font size must be specified in pixels");
  const fontSize = parseInt(fontSizeMatch![1], 10);
  assert(fontSize >= 20, `Font size must be at least 20px, but is ${fontSize}px`);

  // Check for font-weight: bold or >= 700
  const isBold =
    styleAttr.includes("font-weight: bold") ||
    styleAttr.includes("font-weight: 700") ||
    styleAttr.includes("font-weight:700");
  assert(isBold, "Modified rejection reason must have bold font weight");
});
