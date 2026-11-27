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

test("[T5-REQ-005] Standardfall zeigt Logo der Pfefferminzia AG", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // T5-REQ-005: Das Logo der Pfefferminzia AG muss sichtbar sein
  // Prüfe auf ein Bildelement (img) ODER Text, der Pfefferminzia erwähnt
  const hasImgElement = /<img[^>]*>/i.test(html);
  const hasPfefferminziaText = /Pfefferminzia|pfefferminzia/i.test(html);
  const hasLogoElement = /class=['"]*[^'"]*logo[^'"]*['"]|<[^>]*logo/i.test(html);

  const hasLogo =
    hasImgElement || hasPfefferminziaText || hasLogoElement;

  assert.ok(
    hasLogo,
    "HTML muss das Logo der Pfefferminzia AG enthalten (img-Element, 'Pfefferminzia' Text, oder Logo-Element)"
  );
});

test("[T5-REQ-005] Modifizierter Fall mit anderem Anspruchsteller zeigt auch das Logo", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");

  // Erstelle einen modifizierten Fall mit anderem Anspruchsteller und Schadennummer
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00202",
    meta: {
      ...claim.meta,
      currentStage: 4,
    },
    stage1: {
      ...claim.stage1,
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
    },
  };

  const html = run(modifiedClaim);

  // Das Logo muss auch bei modifizierten Claims angezeigt werden
  const hasImgElement = /<img[^>]*>/i.test(html);
  const hasPfefferminziaText = /Pfefferminzia|pfefferminzia/i.test(html);
  const hasLogoElement = /class=['"]*[^'"]*logo[^'"]*['"]|<[^>]*logo/i.test(html);

  const hasLogo =
    hasImgElement || hasPfefferminziaText || hasLogoElement;

  assert.ok(
    hasLogo,
    "HTML muss das Logo auch bei modifizierten Claims enthalten"
  );

  // Stelle sicher, dass die modifizierten Daten korrekt angezeigt werden
  assert.match(html, /SCH-2026-00202/);
  assert.match(html, /Anna Schmidt/);
});
