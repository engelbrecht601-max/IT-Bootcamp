import { test } from "node:test";
import assert from "node:assert/strict";
import { chainDeviation, missingFields } from "./chain.mjs";
import { loadFixtures } from "./fixtures.mjs";

const expected = (name) => loadFixtures().find((f) => f.boundary === "4-ende" && f.testCase === name).claim;

test("eine Akte, die wie die Musterakte endet, weicht nicht ab", () => {
  for (const name of ["standardfall", "grenzfall", "ablehnungskandidat"]) assert.equal(chainDeviation(expected(name), expected(name)), undefined, name);
});

test("Grenzfall ohne Verletzung und ohne Hinweis: Die Bewertung liefert 0 €, und die Übergabe nennt, was davor fehlt", () => {
  const want = expected("grenzfall");
  const got = structuredClone(want);
  delete got.stage1.injury;
  delete got.stage2.hints;
  got.stage3.assessedAmount = 0;
  got.stage4 = { ...got.stage4, settlementDecision: "Ablehnung" };
  delete got.stage4.payoutAmount;
  const dev = chainDeviation(got, want);
  assert.equal(dev.stage, 3);
  assert.match(dev.text, /Schadenbewertung liefert als Betrag 0,00 €, in der Musterakte steht 1\.250,00 €/);
  assert.deepEqual(dev.gaps.map((g) => g.stage), [1, 2]);
  assert.match(dev.gaps[0].text, /Schadenaufnahme gibt die Verletzung nicht weiter/);
  assert.match(dev.gaps[1].text, /Deckungsprüfung gibt die Hinweise an die Bewertung nicht weiter/);
});

test("andere Entscheidung der Deckung fällt als Erstes auf", () => {
  const want = expected("ablehnungskandidat");
  const got = structuredClone(want);
  got.stage2.coverageDecision = "gedeckt";
  const dev = chainDeviation(got, want);
  assert.equal(dev.stage, 2);
  assert.match(dev.text, /Deckungsprüfung liefert als Entscheidung „gedeckt“, in der Musterakte steht „nicht gedeckt“/);
});

test("reicht die Kette noch nicht bis zum Ende, gibt es keine Abweichung zu melden", () => {
  const want = expected("standardfall");
  const { stage3, stage4, ...partial } = structuredClone(want);
  assert.equal(chainDeviation(partial, want), undefined);
  assert.deepEqual(missingFields(2, { stage2: { coverageDecision: "gedeckt" } }, want), ["reasoning", "deductible"]);
});
