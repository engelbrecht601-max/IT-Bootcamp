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

// T5-REQ-006 Criterion 2: Button links to next rejected case
test("[T5-REQ-006] Button verweist auf nächsten abgelehnten Fall in der Liste", () => {
  const baseClaim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create multiple rejected claims
  const rejectedClaim1: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00201",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Anna Müller",
        contact: "anna@example.org",
      },
    },
  };

  const rejectedClaim2: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00202",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Bruno Fischer",
        contact: "bruno@example.org",
      },
    },
  };

  const rejectedClaim3: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00203",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Carla Weber",
        contact: "carla@example.org",
      },
    },
  };

  // Test showing the first rejected case with a list of three rejected cases
  const html = (run as any)(rejectedClaim1, [
    rejectedClaim1,
    rejectedClaim2,
    rejectedClaim3,
  ]);

  // The button should contain a reference to the next claim ID
  assert.match(
    html,
    /SCH-2026-00202|data-next-claim="SCH-2026-00202"|href="#.*00202"|Bruno\s+Fischer/,
    "Navigation button must reference the next rejected case (SCH-2026-00202)"
  );

  // Verify current claim ID is shown
  assert.match(html, /SCH-2026-00201/, "Current claim ID must be shown");

  // Verify the button is marked as active/enabled (not disabled)
  const buttonMatch = html.match(/button[^>]*>([^<]*Nächster[^<]*)<\/button>/i);
  assert(buttonMatch, "Navigation button must exist");

  // The button should not have a disabled attribute
  const isDisabled =
    /button[^>]*disabled[^>]*>([^<]*Nächster[^<]*)<\/button>/i.test(html);
  assert.strictEqual(isDisabled, false, "Button must be enabled when not last case");
});

// T5-REQ-006 Criterion 3: Button disabled on last case
test("[T5-REQ-006] Button deaktiviert bei letztem abgelehnten Fall", () => {
  const baseClaim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create a single rejected claim
  const rejectedClaim: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00301",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Daniel Schmidt",
        contact: "daniel@example.org",
      },
    },
  };

  // Test showing the only rejected case in the list
  const html = (run as any)(rejectedClaim, [rejectedClaim]);

  // The button should still be present
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    "Navigation button must still be present on last case"
  );

  // The button should be disabled
  const isDisabled = /button[^>]*disabled[^>]*>([^<]*Nächster[^<]*)<\/button>/i.test(
    html
  );
  assert.strictEqual(
    isDisabled,
    true,
    "Button must be disabled (disabled attribute) when it is the last case"
  );
});

// T5-REQ-006 Criterion 3: Button enabled when more cases exist
test("[T5-REQ-006] Button aktiv bei nicht-letztem abgelehnten Fall", () => {
  const baseClaim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create multiple rejected claims
  const rejectedClaim1: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00401",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Emma Bauer",
        contact: "emma@example.org",
      },
    },
  };

  const rejectedClaim2: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00402",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Felix Konrad",
        contact: "felix@example.org",
      },
    },
  };

  // Test showing the first rejected case when there's a next one
  const html = (run as any)(rejectedClaim1, [rejectedClaim1, rejectedClaim2]);

  // The button should be present
  const hasNavigationButton = /Nächster\s+(abgelehnter\s+)?Fall|nächste[nr]\s+abgelehnte[nr]/i.test(
    html
  );
  assert.ok(
    hasNavigationButton,
    "Navigation button must be present when not on last case"
  );

  // The button should reference the next claim
  assert.match(
    html,
    /SCH-2026-00402|data-next-claim="SCH-2026-00402"|href="#.*00402|Felix\s+Konrad/,
    "Navigation button must reference the next rejected case (SCH-2026-00402)"
  );

  // The button should be enabled (not disabled)
  const isDisabled = /button[^>]*disabled[^>]*>([^<]*Nächster[^<]*)<\/button>/i.test(
    html
  );
  assert.strictEqual(
    isDisabled,
    false,
    "Button must be enabled (no disabled attribute) when there are more cases"
  );
});

// T5-REQ-006 Criterion 2: Rejection reason of next case is included in navigation data
test("[T5-REQ-006] Ablehnungsgrund der nächsten Akte ist in den Navigationsdaten vorhanden", () => {
  const baseClaim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");

  // Create multiple rejected claims with specific rejection reasons
  const rejectedClaim1: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00501",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Anna Schmitz",
        contact: "anna@example.org",
      },
    },
    stage2: {
      ...baseClaim.stage2,
      reasoning: "Grund für erste Ablehnung",
    },
  };

  const rejectedClaim2: Claim = {
    ...baseClaim,
    claimId: "SCH-2026-00502",
    stage1: {
      ...baseClaim.stage1,
      claimant: {
        name: "Bruno Meyer",
        contact: "bruno@example.org",
      },
    },
    stage2: {
      ...baseClaim.stage2,
      reasoning: "Grund für zweite Ablehnung",
    },
  };

  // Test showing the first rejected case when there's a next one
  const html = (run as any)(rejectedClaim1, [rejectedClaim1, rejectedClaim2]);

  // The HTML must contain the rejection reason of the NEXT case in the navigation data
  assert.match(
    html,
    /Grund für zweite Ablehnung/,
    "Rejection reason of next case must be included in navigation data"
  );

  // The HTML must contain the second case's claimant name
  assert.match(
    html,
    /Bruno\s+Meyer/,
    "Next case claimant name must be included in navigation data"
  );

  // The HTML must contain the second case's claim ID
  assert.match(
    html,
    /SCH-2026-00502/,
    "Next case claim ID must be included in navigation data"
  );
});
