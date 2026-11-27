import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load fixtures
import standardfall12Data from "../../../fixtures/1-2/standardfall.json" with { type: "json" };
import standardfall34Data from "../../../fixtures/3-4/standardfall.json" with { type: "json" };

const standardfall12 = standardfall12Data as unknown as Claim;
const standardfall34 = standardfall34Data as unknown as Claim;

test("[T5-REQ-005] Stage 2 zeigt Bearbeiter Dr. Thomas Weber in Statuszeile", () => {
  const html = run(standardfall12);
  assert(
    html.includes("Bearbeiter: Dr. Thomas Weber"),
    `Expected HTML to contain "Bearbeiter: Dr. Thomas Weber", but got: ${html}`
  );
});

test("[T5-REQ-005] Stage 4 zeigt Bearbeiter Klaus Brenner in Statuszeile", () => {
  const html = run(standardfall34);
  assert(
    html.includes("Bearbeiter: Klaus Brenner"),
    `Expected HTML to contain "Bearbeiter: Klaus Brenner", but got: ${html}`
  );
});

test("[T5-REQ-005] Abgewandelte Kopie mit Stage 2 zeigt Dr. Thomas Weber", () => {
  const modifiedClaim: Claim = {
    ...standardfall12,
    claimId: "SCH-2026-99999",
  };
  const html = run(modifiedClaim);
  assert(
    html.includes("Stage 2") && html.includes("Deckungsprüfung") && html.includes("Bearbeiter: Dr. Thomas Weber"),
    `Expected HTML to show Stage 2 with Dr. Thomas Weber, but got: ${html}`
  );
});

test("[T5-REQ-005] Abgewandelte Kopie mit Stage 4 zeigt Klaus Brenner", () => {
  const modifiedClaim: Claim = {
    ...standardfall34,
    claimId: "SCH-2026-88888",
  };
  const html = run(modifiedClaim);
  assert(
    html.includes("Stage 4") && html.includes("Regulierung") && html.includes("Bearbeiter: Klaus Brenner"),
    `Expected HTML to show Stage 4 with Klaus Brenner, but got: ${html}`
  );
});
