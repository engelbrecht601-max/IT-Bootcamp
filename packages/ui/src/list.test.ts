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

  // Check that stage information shows the correct stage name
  // Standard case is at stage 2 (Deckungsprüfung)
  assert.match(html, /Deckungsprüfung/);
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

test("[T5-REQ-001] Modifizierter Fall mit anderem Anspruchsteller und Stage", () => {
  const claim = loadFixture("fixtures/1-2/standardfall.json");

  // Create a modified claim with different claimant and stage (stage 3 = Bewertung)
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00202",
    meta: {
      ...claim.meta,
      currentStage: 3,
    },
    stage1: {
      ...claim.stage1,
      claimant: {
        name: "Anna Müller",
        contact: "anna.mueller@example.org",
      },
    },
    stage3: {
      assessedAmount: 5000.0,
      calculation: "Beispielrechnung",
      provisional: false,
      completedAt: "2026-11-06T13:40:00Z",
    },
  };

  const html = run(modifiedClaim);

  // Verify the modified claim ID is shown
  assert.match(html, /SCH-2026-00202/);

  // Verify the modified claimant name is shown
  assert.match(html, /Anna Müller/);

  // Verify that the stage name for stage 3 is shown (Bewertung)
  assert.match(html, /Bewertung/);

  // Verify that the original claimant name is NOT shown
  assert.doesNotMatch(html, /Jonas Albers/);

  // Verify that stage 2 name is NOT shown for this stage 3 case
  assert.doesNotMatch(html, /Deckungsprüfung/);
});
