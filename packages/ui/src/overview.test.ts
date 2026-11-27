import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixtures
import ablehnungskandidatData from "../../../fixtures/4-ende/ablehnungskandidat.json" with { type: "json" };
import standardfallData from "../../../fixtures/4-ende/standardfall.json" with { type: "json" };

const ablehnungskandidat = ablehnungskandidatData as unknown as Claim;
const standardfall = standardfallData as unknown as Claim;

test("[T5-REQ-003] Vorgangsübersicht zeigt Ablehnung mit Grund \"Keine Deckung\"", () => {
  const html = run(ablehnungskandidat);
  assert(
    html.includes("Ablehnung – Keine Deckung"),
    `Expected HTML to contain "Ablehnung – Keine Deckung" for rejection case, but got: ${html}`
  );
});

test("[T5-REQ-003] Abgewandelte Kopie mit anderem Schadenbetrag zeigt auch Ablehnung an", () => {
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    stage1: {
      ...ablehnungskandidat.stage1,
      claimedAmount: 5000.0,
      costEstimate: 5000.0
    }
  };
  const html = run(modifiedClaim);
  assert(
    html.includes("Ablehnung – Keine Deckung"),
    `Expected HTML to contain "Ablehnung – Keine Deckung" even with different claim amount, but got: ${html}`
  );
});

test("[T5-REQ-003] Standardfall zeigt keine Ablehnung", () => {
  const html = run(standardfall);
  assert(
    !html.includes("Ablehnung"),
    `Expected HTML to NOT contain "Ablehnung" for approved case, but got: ${html}`
  );
});

test("[T5-REQ-003] Ablehnungsfall mit Deckung zeigt nicht \"Keine Deckung\"", () => {
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    stage2: {
      ...ablehnungskandidat.stage2,
      coverageDecision: "gedeckt"
    }
  };
  const html = run(modifiedClaim);
  assert(
    !html.includes("Ablehnung – Keine Deckung"),
    `Expected HTML to NOT contain "Ablehnung – Keine Deckung" when coverageDecision is "gedeckt", but got: ${html}`
  );
});
