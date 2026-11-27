import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixtures for different stage transitions
import standardfall1to2Data from "../../../fixtures/1-2/standardfall.json" with { type: "json" };
import standardfall2to3Data from "../../../fixtures/2-3/standardfall.json" with { type: "json" };
import standardfall3to4Data from "../../../fixtures/3-4/standardfall.json" with { type: "json" };
import standardfall4endeData from "../../../fixtures/4-ende/standardfall.json" with { type: "json" };

const standardfall1to2 = standardfall1to2Data as unknown as Claim;
const standardfall2to3 = standardfall2to3Data as unknown as Claim;
const standardfall3to4 = standardfall3to4Data as unknown as Claim;
const standardfall4ende = standardfall4endeData as unknown as Claim;

test("[T5-REQ-004] Nach Schadenaufnahme zeigt In Bearbeitung: Deckungsprüfung", () => {
  const html = run(standardfall1to2);
  assert(
    html.includes("In Bearbeitung: Deckungsprüfung"),
    `Expected HTML to contain "In Bearbeitung: Deckungsprüfung", but got: ${html}`
  );
});

test("[T5-REQ-004] Nach Deckungsprüfung zeigt In Bearbeitung: Schadenbewertung", () => {
  const html = run(standardfall2to3);
  assert(
    html.includes("In Bearbeitung: Schadenbewertung"),
    `Expected HTML to contain "In Bearbeitung: Schadenbewertung", but got: ${html}`
  );
});

test("[T5-REQ-004] Nach Schadenbewertung zeigt In Bearbeitung: Regulierung", () => {
  const html = run(standardfall3to4);
  assert(
    html.includes("In Bearbeitung: Regulierung"),
    `Expected HTML to contain "In Bearbeitung: Regulierung", but got: ${html}`
  );
});

test("[T5-REQ-004] Nach Regulierung zeigt nicht In Bearbeitung", () => {
  const html = run(standardfall4ende);
  assert(
    !html.includes("In Bearbeitung"),
    `Expected HTML to NOT contain "In Bearbeitung" when case is completed, but got: ${html}`
  );
});

test("[T5-REQ-004] Abgewandelte Kopie mit Stage 2 zeigt Deckungsprüfung", () => {
  // Create a modified claim with different claimant name to verify it's not hardcoded
  const modifiedClaim: Claim = {
    ...standardfall1to2,
    claimId: "SCH-2026-99999",
  };
  const html = run(modifiedClaim);
  assert(
    html.includes("In Bearbeitung: Deckungsprüfung"),
    `Expected modified claim at stage 2 to show "In Bearbeitung: Deckungsprüfung", but got: ${html}`
  );
});
