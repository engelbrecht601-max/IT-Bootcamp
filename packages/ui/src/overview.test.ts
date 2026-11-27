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
    html.includes("Abgelehnt") && html.includes("Keine Deckung"),
    `Expected HTML to contain "Abgelehnt" and "Keine Deckung" for rejection case, but got: ${html}`
  );
});

test("[T5-REQ-003] Abgewandelte Kopie mit anderem Betrag zeigt Ablehnung deutlich an", () => {
  const modifiedClaim: Claim = {
    ...ablehnungskandidat,
    stage1: {
      ...ablehnungskandidat.stage1,
      claimedAmount: 2500.0,
      costEstimate: 2500.0
    }
  };
  const html = run(modifiedClaim);
  assert(
    html.includes("Abgelehnt") && html.includes("Keine Deckung"),
    `Expected HTML to contain "Abgelehnt" and "Keine Deckung" even with different amount, but got: ${html}`
  );
});

test("[T5-REQ-003] Standardfall zeigt keine Ablehnung", () => {
  const html = run(standardfall);
  assert(
    !html.includes("Abgelehnt"),
    `Expected HTML to NOT contain "Abgelehnt" for approved case, but got: ${html}`
  );
});
