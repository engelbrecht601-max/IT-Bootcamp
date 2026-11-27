import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to load incoming claims from fixtures
function loadIncoming(filename: string): Claim {
  const path = `./akten/eingang/${filename}.json`;
  const content = readFileSync(path, "utf-8");
  return JSON.parse(content);
}

// Criterion 1: Package delivery person with both injury and damaged item
test("[T1-REQ-002] Gegeben Meldung von Paketzusteller mit Handgelenkbruch und beschädigtem Handy, wenn erfasst, dann wird Personenschaden mit Verletzung und beschädigtem Handy gespeichert", async () => {
  // Load the grenzfall fixture (which has the injury case) and modify it to include damaged items
  const incoming = loadIncoming("grenzfall");

  // Add information about damaged phone to the report
  if (incoming.report && incoming.report.answers) {
    incoming.report.answers.damagedItems = "Handy";
    incoming.report.answers.description = "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt, hat sich das Handgelenk gebrochen und sein Handy wurde beschädigt. Der Winterdienst war laut Mietvertrag an die Mieter im Erdgeschoss übertragen. Der Anwalt des Zustellers meldet sich erst jetzt.";
  }

  const result = run(incoming);

  // Should process successfully
  assert(result.stage1, "stage1 block must be created");

  // Should identify as personal injury
  assert.equal(result.stage1.damageType, "Personenschaden", "damageType must be Personenschaden");

  // Should capture the injury exactly as specified
  assert.equal(result.stage1.injury, "Handgelenk gebrochen", "injury must be exactly 'Handgelenk gebrochen'");

  // Should capture damaged items
  assert(result.stage1.damagedItems, "damagedItems must be present");
  assert(Array.isArray(result.stage1.damagedItems), "damagedItems must be an array");
  assert(result.stage1.damagedItems.length > 0, "damagedItems array must not be empty");

  // Check if phone is in damaged items - look for German word "Handy" or English "phone"
  const hasPhone = (result.stage1.damagedItems as any[]).some(item => {
    if (typeof item === 'object' && item !== null && item.item) {
      const itemLower = String(item.item).toLowerCase();
      return itemLower.includes('handy') || itemLower.includes('phone') || itemLower.includes('mobiltelefon');
    }
    return false;
  });
  assert(hasPhone, "damagedItems must contain the phone (Handy)");

  // Should advance normally
  assert.equal(result.meta.currentStage, 2, "currentStage must advance to 2");

  // No error
  assert(!result.error, "no error block should be present");

  // Trace should be present
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage must be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be 'erfasst'");
});
