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

test("[T5-REQ-001] Standardfall zeigt Schadennummer, Anspruchsteller und Stage", () => {
  const claim = loadFixture("fixtures/1-2/standardfall.json");
  const html = run(claim);

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00101/);

  // Check that the claimant name is present
  assert.match(html, /Jonas Albers/);

  // Check that stage information is present (current stage is 2)
  assert.match(html, /[Ss]tage?|[Aa]bearbeitung/);
});

test("[T5-REQ-001] Abgeschlossener Fall zeigt grünen Haken und 'Abgeschlossen'", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // Check that "Abgeschlossen" text is present
  assert.match(html, /Abgeschlossen/);

  // Check for green indicator (checkmark symbol or class containing "green")
  // Could be a checkmark emoji ✓, HTML entity &#10003;, or a class name
  const hasCheckmark =
    /✓|✔|&#10003;|&check;|green|success/i.test(html);
  assert.ok(
    hasCheckmark,
    "Should contain a green indicator (checkmark or success class)"
  );
});

test("[T5-REQ-001] Modifizierter Fall mit anderem Betrag und Anspruchsteller", () => {
  const claim = loadFixture("fixtures/1-2/standardfall.json");

  // Create a modified claim with different values
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00202",
    stage1: {
      ...claim.stage1,
      claimant: {
        name: "Anna Müller",
        contact: "anna.mueller@example.org",
      },
      claimedAmount: 5500.0,
    },
  };

  const html = run(modifiedClaim);

  // Verify the modified claim ID is shown
  assert.match(html, /SCH-2026-00202/);

  // Verify the modified claimant name is shown
  assert.match(html, /Anna Müller/);

  // Verify that the original claimant name is NOT shown
  assert.doesNotMatch(html, /Jonas Albers/);
});
