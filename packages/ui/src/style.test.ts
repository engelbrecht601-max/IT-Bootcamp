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
  const claim = loadFixture("fixtures/1-2/standardfall.json");
  const html = run(claim);

  // Check that the HTML contains a peppermint green background color
  // Peppermint green can be represented in various ways:
  // - Hex codes like #98FF98, #98D98E, #90EE90, #AFDBF5
  // - CSS keywords like mintcream, lightgreen, palegreen, mediumaquamarine
  // - RGB/RGBA formats like rgb(152, 255, 152)

  const hasMintGreenBackground =
    /background-color\s*:\s*(#(98|9[0-9A-Fa-f]|A[0-9A-Fa-f]|9E|90|8[8-9A-Fa-f])[0-9A-Fa-f]{4}|mintcream|lightgreen|palegreen|mediumaquamarine|rgb\s*\(\s*(1[0-2][0-9]|9[0-9]|[0-9]{1,2})\s*,\s*(2[0-4][0-9]|25[0-5]|1[0-9]{1,2}|[0-9]{1,2})\s*,\s*(1[0-2][0-9]|9[0-9]|[0-9]{1,2})\s*\))/i.test(html);

  assert.ok(
    hasMintGreenBackground,
    "HTML should contain a peppermint green background color (e.g., #98FF98, mintcream, or similar)"
  );

  // Also verify the claim data is still present
  assert.match(html, /SCH-2026-00101/);
  assert.match(html, /Jonas Albers/);
});

test("[T5-REQ-004] Modifizierter Standardfall mit anderem Fall zeigt trotzdem Pfefferminzgrünen Hintergrund", () => {
  const claim = loadFixture("fixtures/1-2/standardfall.json");

  // Create a modified claim with different details but still at stage 2
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00205",
    meta: {
      ...claim.meta,
      currentStage: 2,
    },
    stage1: {
      ...claim.stage1,
      claimant: {
        name: "Maria Schmidt",
        contact: "maria.schmidt@example.org",
      },
      damageType: "Personenschaden",
      description: "Verschütteter heißer Kaffee in der Treppe.",
      claimedAmount: 1500.0,
    },
    stage2: {
      completedAt: "2026-11-05T14:30:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Typischer Haftpflichtschaden im Wohngebäude.",
      deductible: 100.0,
    },
  };

  const html = run(modifiedClaim);

  // Check that the modified claim also has peppermint green background
  const hasMintGreenBackground =
    /background-color\s*:\s*(#(98|9[0-9A-Fa-f]|A[0-9A-Fa-f]|9E|90|8[8-9A-Fa-f])[0-9A-Fa-f]{4}|mintcream|lightgreen|palegreen|mediumaquamarine|rgb\s*\(\s*(1[0-2][0-9]|9[0-9]|[0-9]{1,2})\s*,\s*(2[0-4][0-9]|25[0-5]|1[0-9]{1,2}|[0-9]{1,2})\s*,\s*(1[0-2][0-9]|9[0-9]|[0-9]{1,2})\s*\))/i.test(html);

  assert.ok(
    hasMintGreenBackground,
    "Modified claim should also display peppermint green background"
  );

  // Verify the modified claim data is shown
  assert.match(html, /SCH-2026-00205/);
  assert.match(html, /Maria Schmidt/);

  // Verify the original claimant name is NOT shown
  assert.doesNotMatch(html, /Jonas Albers/);
});
