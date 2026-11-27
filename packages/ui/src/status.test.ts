import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixtures
import standardfallData from "../../../fixtures/4-ende/standardfall.json" with { type: "json" };
import ablehnungskandidatData from "../../../fixtures/4-ende/ablehnungskandidat.json" with { type: "json" };

const standardfall = standardfallData as unknown as Claim;
const ablehnungskandidat = ablehnungskandidatData as unknown as Claim;

test("[T5-REQ-001] Standardfall zeigt Stage und Zahlungsbetrag", () => {
  const html = run(standardfall);
  assert(
    html.includes("Stage 4") && html.includes("Zahlung durchgeführt") && html.includes("2.090,00 €"),
    `Expected HTML to contain "Stage 4", "Zahlung durchgeführt", and "2.090,00 €", but got: ${html}`
  );
});

test("[T5-REQ-001] Ablehnungsfall zeigt Stage und Ablehnungsgrund", () => {
  const html = run(ablehnungskandidat);
  assert(
    html.includes("Stage 4") && html.includes("Ablehnung") && html.includes("Keine Deckung"),
    `Expected HTML to contain "Stage 4", "Ablehnung", and "Keine Deckung", but got: ${html}`
  );
});
