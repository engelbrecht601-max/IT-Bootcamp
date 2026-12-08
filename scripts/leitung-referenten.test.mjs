import assert from "node:assert/strict";
import { test } from "node:test";
import { nameProblem, register } from "../deploy/leitung/bin/referenten.mjs";

test("Leitungsterminal: höchstens drei verschiedene Namen, bekannte kommen immer wieder hinein", () => {
  let list = [];
  for (const n of ["Anna", "Ben", "Cem"]) list = register(list, n, 3).list;
  assert.deepEqual(list, ["Anna", "Ben", "Cem"]);
  const again = register(list, "  anna ", 3);
  assert.equal(again.known, true);
  assert.equal(again.name, "Anna", "die Schreibweise der ersten Anmeldung bleibt");
  assert.deepEqual(again.list, list);
  const fourth = register(list, "Dora", 3);
  assert.match(fourth.refused, /schon 3 Personen angemeldet: Anna, Ben, Cem/);
  assert.equal(fourth.list, undefined);
});

test("Leitungsterminal: nur Vornamen", () => {
  assert.equal(nameProblem("Jan B."), null);
  assert.equal(nameProblem("Anna Lena"), null);
  assert.match(nameProblem(""), /Namen/);
  assert.match(nameProblem("rm -rf /"), /Vornamen/);
});
