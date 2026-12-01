import { test } from "node:test";
import assert from "node:assert/strict";
import { applyChanges, parseValue, setPath } from "./probe.mjs";

test("parseValue: Zahl, Wahrheitswert, Text und null", () => {
  assert.equal(parseValue("250"), 250);
  assert.equal(parseValue("1234.5"), 1234.5);
  assert.equal(parseValue("true"), true);
  assert.equal(parseValue("false"), false);
  assert.equal(parseValue("null"), undefined);
  assert.equal(parseValue('"Marta Albrecht"'), "Marta Albrecht");
  assert.equal(parseValue('"250"'), "250");
  assert.equal(parseValue("2024-01-01"), "2024-01-01");
});

test("setPath setzt, legt Zwischenebenen an und entfernt", () => {
  const claim = { stage1: { claimant: { name: "A" }, costEstimate: 100 } };
  setPath(claim, "stage1.claimant.name", "B");
  setPath(claim, "stage2.hints", "x");
  setPath(claim, "stage1.costEstimate", undefined);
  assert.deepEqual(claim, { stage1: { claimant: { name: "B" } }, stage2: { hints: "x" } });
});

test("applyChanges ändert eine Kopie und meldet kaputte Angaben", () => {
  const claim = { stage1: { incidentDate: "2026-11-01" } };
  const out = applyChanges(claim, ["stage1.incidentDate=2024-01-01", "stage1.claimedAmount=2000"]);
  assert.deepEqual(out, { stage1: { incidentDate: "2024-01-01", claimedAmount: 2000 } });
  assert.equal(claim.stage1.incidentDate, "2026-11-01");
  assert.throws(() => applyChanges(claim, ["ohneGleich"]), /pfad=wert/);
});
