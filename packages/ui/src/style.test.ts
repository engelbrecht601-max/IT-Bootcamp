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

test("[T5-REQ-004] Standardfall zeigt Pfefferminzgrünen Hintergrund", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // T5-REQ-004: Check for peppermint green background specifically
  // Peppermint green is typically #98FF98 or similar light green colors
  // Must be strict to avoid false positives like #900000 (dark red) or #9000FF (violet)

  // Extract the background-color value from the HTML
  const bgColorMatch = html.match(/background-color\s*:\s*([^;]+)/);
  assert.ok(bgColorMatch, "HTML should contain a background-color style");

  const bgColorValue = bgColorMatch[1].trim().toLowerCase();

  // Validate it's a peppermint green (greenish) color, not dark red or violet
  // Check for hex color in the green range (#90FF90 to #9FFFFF, typical mint greens)
  const hexMatch = bgColorValue.match(/#([0-9a-f]{6})/);

  if (hexMatch) {
    const hexColor = hexMatch[1].toUpperCase();
    const r = parseInt(hexColor.substring(0, 2), 16);
    const g = parseInt(hexColor.substring(2, 4), 16);
    const b = parseInt(hexColor.substring(4, 6), 16);

    // Peppermint green should have high green value, and low red/blue or balanced
    // #98FF98 = r:152, g:255, b:152
    // Should NOT be #900000 (r:144, g:0, b:0) or #9000FF (r:144, g:0, b:255)
    assert.ok(
      g > 100 && g > r && g > b,
      `Background color (${hexColor}) should have high green component for peppermint green (got r:${r}, g:${g}, b:${b})`
    );
  } else {
    // If not hex, accept only specific CSS keywords for mint green
    const validMintKeywords = ["mintcream", "lightgreen", "palegreen", "honeydew"];
    assert.ok(
      validMintKeywords.includes(bgColorValue),
      `Background color should be a peppermint green color, got: ${bgColorValue}`
    );
  }

  // Also verify the claim data is still present
  assert.match(html, /SCH-2026-00101/);
  assert.match(html, /Jonas Albers/);
});

test("[T5-REQ-004] Modifizierter Standardfall mit anderem Fall zeigt trotzdem Pfefferminzgrünen Hintergrund", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");

  // Create a modified claim with different details to verify color is not hardcoded for specific cases
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00205",
    meta: {
      ...claim.meta,
      currentStage: 4,
      testCase: "Standardfall",
    },
    stage1: {
      ...claim.stage1,
      damageType: "Personenschaden",
      claimant: {
        name: "Maria Schmidt",
        contact: "maria.schmidt@example.org",
      },
      description: "Besucher hat sich auf Treppe das Bein gebrochen.",
      claimedAmount: 5000.0,
    },
    stage2: {
      completedAt: "2026-11-06T10:00:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Haftpflichtschaden gegenüber Besuchern ist gedeckt.",
      deductible: 250.0,
    },
    stage3: {
      completedAt: "2026-11-08T14:00:00Z",
      assessedAmount: 4750.0,
      calculation: "5.000 € − 250 € Selbstbehalt = 4.750 €",
      provisional: false,
    },
    stage4: {
      completedAt: "2026-11-09T09:00:00Z",
      settlementDecision: "Zahlung",
      payoutAmount: 4750.0,
    },
  };

  const html = run(modifiedClaim);

  // Extract and validate the background color
  const bgColorMatch = html.match(/background-color\s*:\s*([^;]+)/);
  assert.ok(bgColorMatch, "HTML should contain a background-color style");

  const bgColorValue = bgColorMatch[1].trim().toLowerCase();

  // Validate it's a peppermint green (greenish) color
  const hexMatch = bgColorValue.match(/#([0-9a-f]{6})/);

  if (hexMatch) {
    const hexColor = hexMatch[1].toUpperCase();
    const r = parseInt(hexColor.substring(0, 2), 16);
    const g = parseInt(hexColor.substring(2, 4), 16);
    const b = parseInt(hexColor.substring(4, 6), 16);

    // Peppermint green must have high green component
    assert.ok(
      g > 100 && g > r && g > b,
      `Background color (${hexColor}) should have high green component (got r:${r}, g:${g}, b:${b})`
    );
  }

  // Verify the modified claim data is shown
  assert.match(html, /SCH-2026-00205/);
  assert.match(html, /Maria Schmidt/);

  // Verify the original claimant name is NOT shown
  assert.doesNotMatch(html, /Jonas Albers/);
});

test("[T5-REQ-004] Hintergrundfarbe ist nicht dunkelrot oder violett", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // T5-REQ-004: Verify the background color is peppermint green, NOT dark red or violet
  const bgColorMatch = html.match(/background-color\s*:\s*([^;]+)/);
  assert.ok(bgColorMatch, "HTML should contain a background-color style");

  const bgColorValue = bgColorMatch[1].trim().toLowerCase();

  // Extract hex color if present
  const hexMatch = bgColorValue.match(/#([0-9a-f]{6})/);

  if (hexMatch) {
    const hexColor = hexMatch[1].toUpperCase();
    const r = parseInt(hexColor.substring(0, 2), 16);
    const g = parseInt(hexColor.substring(2, 4), 16);
    const b = parseInt(hexColor.substring(4, 6), 16);

    // Dark red (#900000) would be: r:144, g:0, b:0
    assert.ok(
      !(r > 100 && g === 0 && b === 0),
      `Background color ${hexColor} should not be dark red (#900000)`
    );

    // Violet (#9000FF) would be: r:144, g:0, b:255
    assert.ok(
      !(r > 100 && g === 0 && b > 200),
      `Background color ${hexColor} should not be violet (#9000FF)`
    );

    // Peppermint green must have significantly higher green than red and blue
    assert.ok(
      g > 100 && g > r + 50 && g > b + 50,
      `Background color ${hexColor} should be peppermint green with green component much higher than red and blue`
    );
  }
});
