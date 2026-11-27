import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixtures
import standardfallData from "../../../fixtures/4-ende/standardfall.json" with { type: "json" };
import ablehnungskandidatData from "../../../fixtures/4-ende/ablehnungskandidat.json" with { type: "json" };
import grenzfallData from "../../../fixtures/4-ende/grenzfall.json" with { type: "json" };

const standardfall = standardfallData as unknown as Claim;
const ablehnungskandidat = ablehnungskandidatData as unknown as Claim;
const grenzfall = grenzfallData as unknown as Claim;

test("[T5-REQ-001] Standardfall zeigt Stage und Zahlungsbetrag", () => {
  const html = run(standardfall);
  assert(
    html.includes("Stage 4") && html.includes("Zahlung durchgeführt") && html.includes("2.090,00 €"),
    `Expected HTML to contain "Stage 4", "Zahlung durchgeführt", and "2.090,00 €", but got: ${html}`
  );
});

test("[T5-REQ-001] Ablehnungsfall zeigt Stage und Ablehnungsgrund", () => {
  const html = run(ablehnungskandidat);
  assert(
    html.includes("Stage 4") && html.includes("Abgelehnt") && html.includes("Keine Deckung"),
    `Expected HTML to contain "Stage 4", "Abgelehnt", and "Keine Deckung", but got: ${html}`
  );
});

test("[T5-REQ-002] Grenzfall zeigt Deckungsentscheidung unter Vorbehalt deutlich an", () => {
  const html = run(grenzfall);
  assert(
    html.includes("unter Vorbehalt"),
    `Expected HTML to contain "unter Vorbehalt", but got: ${html}`
  );
});

test("[T5-REQ-002] Abgewandelte Kopie mit anderem Betrag zeigt auch unter Vorbehalt an", () => {
  const modifiedClaim: Claim = {
    ...grenzfall,
    stage4: {
      ...grenzfall.stage4,
      payoutAmount: 2500.0
    }
  };
  const html = run(modifiedClaim);
  assert(
    html.includes("unter Vorbehalt"),
    `Expected HTML to contain "unter Vorbehalt" with modified amount, but got: ${html}`
  );
});

test("[T5-REQ-003] Ablehnungsfall zeigt das Wort Abgelehnt in roter Farbe", () => {
  const html = run(ablehnungskandidat);
  // Check that the word "Abgelehnt" appears in a span with red color
  assert(
    html.includes('color: red;') && html.includes('Abgelehnt'),
    `Expected HTML to contain "Abgelehnt" with "color: red;" style, but got: ${html}`
  );
  // Further verification: the red span should contain exactly "Abgelehnt"
  const redSpanMatch = html.match(/<span style="color: red;">Abgelehnt/);
  assert(
    redSpanMatch,
    `Expected HTML to contain <span style="color: red;">Abgelehnt, but got: ${html}`
  );
});

test("[T5-REQ-003] Standardfall zeigt nicht Abgelehnt", () => {
  const html = run(standardfall);
  assert(
    !html.includes("Abgelehnt"),
    `Expected HTML to NOT contain "Abgelehnt" in standard case, but got: ${html}`
  );
});

test("[T5-REQ-003] Abgewandelte Kopie mit Ablehnung zeigt Abgelehnt rot an", () => {
  // Create a modified claim with a rejection settlement decision but different amount
  const modifiedClaim: Claim = {
    ...standardfall,
    stage4: {
      ...standardfall.stage4,
      settlementDecision: "Ablehnung",
      payoutAmount: undefined
    },
    stage2: {
      ...standardfall.stage2,
      coverageDecision: "nicht gedeckt"
    }
  };
  const html = run(modifiedClaim);
  // Check that "Abgelehnt" appears with red color
  assert(
    html.includes('color: red;') && html.includes('Abgelehnt'),
    `Expected modified claim with rejection to show "Abgelehnt" in red, but got: ${html}`
  );
  // Verify it has the correct span structure
  const redSpanMatch = html.match(/<span style="color: red;">Abgelehnt/);
  assert(
    redSpanMatch,
    `Expected HTML to contain <span style="color: red;">Abgelehnt, but got: ${html}`
  );
});

test("[T5-REQ-006] Ablehnungsfall zeigt deutliche Warnung neben Statuszeile an", () => {
  const html = run(ablehnungskandidat);
  // Check that there's a warning element (should be visually distinct/prominent)
  // The HTML should contain some form of warning alert besides the status line
  assert(
    html.includes('warning') || html.includes('alert') || html.includes('Warnung') || html.match(/<div[^>]*style="[^"]*background[^"]*red/i),
    `Expected HTML to contain a visual warning element for rejection case, but got: ${html}`
  );
});

test("[T5-REQ-006] Standardfall zeigt keine Warnung an", () => {
  const html = run(standardfall);
  // The standard case should not show a rejection warning
  // (It's OK to have "color: red;" for other elements, but not a separate warning box)
  const hasWarningAlert = html.includes('warning') ||
                         html.includes('alert') ||
                         (html.includes('Warnung') && !html.includes('Statuszeile'));
  assert(
    !hasWarningAlert,
    `Expected HTML to NOT contain a warning element for standard case, but got: ${html}`
  );
});

test("[T5-REQ-006] Abgewandelte Kopie mit anderer Schadennummer und Ablehnung zeigt Warnung an", () => {
  // Create a modified claim with same rejection status but different claim ID and amount
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    claimId: "SCH-2026-99999",
    stage1: {
      ...ablehnungskandidat.stage1,
      claimedAmount: 5500,
      costEstimate: 5500
    }
  };
  const html = run(modifiedClaim);
  // Should still show the warning even with modified data
  assert(
    html.includes('warning') || html.includes('alert') || html.includes('Warnung') || html.match(/<div[^>]*style="[^"]*background[^"]*red/i),
    `Expected modified rejection case to show warning element, but got: ${html}`
  );
});
