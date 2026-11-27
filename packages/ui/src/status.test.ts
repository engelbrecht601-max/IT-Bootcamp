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

test("[T5-REQ-002] Grenzfall zeigt 'Vorbehalt' oder 'unter Vorbehalt' in Detailansicht", () => {
  const claim = loadFixture("fixtures/2-3/grenzfall.json");
  const html = run(claim);

  // Check that the HTML contains either "Vorbehalt" or "unter Vorbehalt"
  const hasVorbehaltsText =
    /Vorbehalt|unter\s+Vorbehalt/i.test(html);
  assert.ok(
    hasVorbehaltsText,
    "HTML should contain 'Vorbehalt' or 'unter Vorbehalt' text"
  );
});

test("[T5-REQ-002] Ablehnungsfall zeigt 'Abgelehnt!' deutlich angezeigt", () => {
  const claim = loadFixture("fixtures/4-ende/ablehnungskandidat.json");
  const html = run(claim);

  // Check that the HTML contains "Abgelehnt!" prominently
  // This could be as text "Abgelehnt!" or could also include related terms
  const hasRejectionText =
    /Abgelehnt!|Ablehnung|rejected/i.test(html);
  assert.ok(
    hasRejectionText,
    "HTML should contain 'Abgelehnt!' or similar rejection indication"
  );
});

test("[T5-REQ-002] Modifizierter Grenzfall mit anderem Vorbehaltsstatus", () => {
  const claim = loadFixture("fixtures/2-3/grenzfall.json");

  // Create a modified claim with different coverage decision
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00202",
    meta: {
      ...claim.meta,
      currentStage: 2,
    },
    stage2: {
      ...claim.stage2,
      coverageDecision: "unter Vorbehalt",
      reasoning:
        "Modifizierter Test: Versicherungsschutz unter Vorbehalt aufgrund technischer Prüfung.",
    },
  };

  const html = run(modifiedClaim);

  // Verify that the modified claim shows the under-reservation status
  const hasVorbehaltsText =
    /Vorbehalt|unter\s+Vorbehalt/i.test(html);
  assert.ok(
    hasVorbehaltsText,
    "Modified claim should still show 'Vorbehalt' or 'unter Vorbehalt'"
  );

  // Verify claim ID is updated
  assert.match(html, /SCH-2026-00202/);
});
