import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PALETTE, TONES, brandLine, makeBrand, pick, readBrand, writeBrand } from "./brand.mjs";

test("pick nimmt Nummer oder Namen und sonst den Vorschlag", () => {
  assert.equal(pick(PALETTE, "2").name, "Petrol");
  assert.equal(pick(PALETTE, " violett ").name, "Violett");
  assert.equal(pick(PALETTE, "", 4).name, "Graphit");
  assert.equal(pick(PALETTE, "99", 1).name, "Petrol");
});

test("makeBrand übernimmt die Wahl der Gruppe", () => {
  const brand = makeBrand({ name: "  Nordlicht   Versicherung ", color: "1", accent: "7", tone: "2" }, 3);
  assert.deepEqual(brand, { name: "Nordlicht Versicherung", color: PALETTE[0], accent: PALETTE[6], tone: "herzlich" });
});

test("makeBrand schlägt je Gruppe etwas anderes vor, wenn nichts gewählt wurde", () => {
  const brands = [1, 2, 3, 4, 5].map((g) => makeBrand({}, g));
  assert.equal(new Set(brands.map((b) => b.color.hex)).size, 5);
  assert.equal(brands[0].name, "Versicherung Gruppe 1");
  for (const b of brands) assert.notEqual(b.color.hex, b.accent.hex);
});

test("makeBrand: zweimal dieselbe Farbe wird zu zwei verschiedenen, Sonderzeichen fallen aus dem Namen", () => {
  const brand = makeBrand({ name: '<b>Alpen & "Tal"</b>', color: "3", accent: "3" }, 1);
  assert.notEqual(brand.color.hex, brand.accent.hex);
  assert.equal(brand.name, "bAlpen Tal/b");
});

test("die Palette enthält kein Rot, Gelb oder Grün: Die gehören dem Status", () => {
  for (const { name } of PALETTE) assert.doesNotMatch(name, /rot|gelb|grün|orange/i);
  assert.equal(TONES.length, 3);
});

test("writeBrand und readBrand, brandLine für die Anweisung", () => {
  const dir = mkdtempSync(join(tmpdir(), "brand-"));
  assert.equal(readBrand(dir), undefined);
  const brand = makeBrand({ name: "Nordlicht", color: "2", accent: "9", tone: "knapp" }, 2);
  writeBrand(brand, dir);
  assert.deepEqual(readBrand(dir), brand);
  assert.match(brandLine(brand), /„Nordlicht“, Hauptfarbe Petrol #0b6e7f, zweite Farbe Sand #c9b8a0, Ton knapp/);
  assert.match(brandLine(undefined), /noch nicht festgelegt/);
});
