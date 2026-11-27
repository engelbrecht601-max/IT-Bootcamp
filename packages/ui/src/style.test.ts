import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Claim } from "./claim.js";
import { run } from "./index.js";

function loadFixture(path: string): Claim {
  const content = readFileSync(resolve(path), "utf-8");
  return JSON.parse(content) as Claim;
}

test("[T5-REQ-004] Standardfall zeigt helles Pfefferminzgrün mit korrekten RGB-Bereichen", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // T5-REQ-004: Hintergrund muss helles Pfefferminzgrün sein
  // RGB-Werte: Rot: 100–200, Grün: >200, Blau: 100–200
  // Beispiel: RGB(152, 223, 148)

  const bgColorMatch = html.match(/background-color\s*:\s*([^;]+)/);
  assert.ok(bgColorMatch, "HTML muss ein background-color Stil enthalten");

  const bgColorValue = bgColorMatch[1].trim().toLowerCase();
  const hexMatch = bgColorValue.match(/#([0-9a-f]{6})/);

  assert.ok(hexMatch, `Hintergrundfarbe muss im Hex-Format sein, erhalten: ${bgColorValue}`);

  const hexColor = hexMatch[1].toUpperCase();
  const r = parseInt(hexColor.substring(0, 2), 16);
  const g = parseInt(hexColor.substring(2, 4), 16);
  const b = parseInt(hexColor.substring(4, 6), 16);

  // Prüfe strikte RGB-Grenzen für helles Pfefferminzgrün
  assert.ok(
    r >= 100 && r <= 200,
    `Rot sollte zwischen 100 und 200 sein, erhalten: ${r} in Farbe ${hexColor}`
  );
  assert.ok(
    g > 200,
    `Grün sollte über 200 sein, erhalten: ${g} in Farbe ${hexColor}`
  );
  assert.ok(
    b >= 100 && b <= 200,
    `Blau sollte zwischen 100 und 200 sein, erhalten: ${b} in Farbe ${hexColor}`
  );

  // Zusätzlich: Stelle sicher, dass es kein Neongrün wie #00FF00 ist
  assert.ok(
    !(r < 100 && g > 200 && b < 100),
    `Farbe sollte nicht Neongrün (#00FF00) sein, erhalten ${hexColor}`
  );

  // Verifikation: Die Claim-Daten sind immer noch vorhanden
  assert.match(html, /SCH-2026-00101/);
  assert.match(html, /Jonas Albers/);
});

test("[T5-REQ-004] Abgewandelte Akte mit anderem Namen und Schadenart zeigt gleiche Hintergrundfarbe", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");

  // Erstelle abgewandelte Akte mit anderen Details für Personenschaden
  const modifiedClaim: Claim = {
    ...claim,
    claimId: "SCH-2026-00205",
    meta: {
      ...claim.meta,
      currentStage: 4,
      testCase: "Standardfall",
    },
    stage1: {
      ...claim.stage1,
      damageType: "Personenschaden",
      claimant: {
        name: "Maria Schmidt",
        contact: "maria.schmidt@example.org",
      },
      description: "Besucher hat sich auf Treppe das Bein gebrochen.",
      claimedAmount: 5000.0,
    },
    stage2: {
      completedAt: "2026-11-06T10:00:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Haftpflichtschaden gegenüber Besuchern ist gedeckt.",
      deductible: 250.0,
    },
    stage3: {
      completedAt: "2026-11-08T14:00:00Z",
      assessedAmount: 4750.0,
      calculation: "5.000 € − 250 € Selbstbehalt = 4.750 €",
      provisional: false,
    },
    stage4: {
      completedAt: "2026-11-09T09:00:00Z",
      settlementDecision: "Zahlung",
      payoutAmount: 4750.0,
    },
  };

  const html = run(modifiedClaim);

  // Prüfe die Hintergrundfarbe mit denselben strikten Grenzen
  const bgColorMatch = html.match(/background-color\s*:\s*([^;]+)/);
  assert.ok(bgColorMatch, "HTML muss ein background-color Stil enthalten");

  const bgColorValue = bgColorMatch[1].trim().toLowerCase();
  const hexMatch = bgColorValue.match(/#([0-9a-f]{6})/);

  assert.ok(hexMatch, `Hintergrundfarbe muss im Hex-Format sein, erhalten: ${bgColorValue}`);

  const hexColor = hexMatch[1].toUpperCase();
  const r = parseInt(hexColor.substring(0, 2), 16);
  const g = parseInt(hexColor.substring(2, 4), 16);
  const b = parseInt(hexColor.substring(4, 6), 16);

  // Prüfe strikte RGB-Grenzen
  assert.ok(
    r >= 100 && r <= 200,
    `Rot sollte zwischen 100 und 200 sein, erhalten: ${r}`
  );
  assert.ok(
    g > 200,
    `Grün sollte über 200 sein, erhalten: ${g}`
  );
  assert.ok(
    b >= 100 && b <= 200,
    `Blau sollte zwischen 100 und 200 sein, erhalten: ${b}`
  );

  // Verifikation: Die abgewandelten Daten sind vorhanden
  assert.match(html, /SCH-2026-00205/);
  assert.match(html, /Maria Schmidt/);

  // Alte Daten sollten nicht erscheinen
  assert.doesNotMatch(html, /Jonas Albers/);
  assert.doesNotMatch(html, /SCH-2026-00101/);
});

test("[T5-REQ-004] Hintergrundfarbe ist helles Pfefferminzgrün, nicht Neongrün oder andere Farben", () => {
  const claim = loadFixture("fixtures/4-ende/standardfall.json");
  const html = run(claim);

  // T5-REQ-004: Hintergrund muss helles Pfefferminzgrün sein, nicht grell
  // Es darf nicht Neongrün (#00FF00), Dunkelrot, Violett oder andere Farben sein

  const bgColorMatch = html.match(/background-color\s*:\s*([^;]+)/);
  assert.ok(bgColorMatch, "HTML muss ein background-color Stil enthalten");

  const bgColorValue = bgColorMatch[1].trim().toLowerCase();
  const hexMatch = bgColorValue.match(/#([0-9a-f]{6})/);

  assert.ok(hexMatch, `Hintergrundfarbe muss im Hex-Format sein, erhalten: ${bgColorValue}`);

  const hexColor = hexMatch[1].toUpperCase();
  const r = parseInt(hexColor.substring(0, 2), 16);
  const g = parseInt(hexColor.substring(2, 4), 16);
  const b = parseInt(hexColor.substring(4, 6), 16);

  // Prüfe, dass es nicht Neongrün (#00FF00 = RGB(0, 255, 0)) ist
  assert.ok(
    !(r < 100 && g > 200 && b < 100),
    `Farbe sollte nicht Neongrün (#00FF00) sein mit RGB(${r},${g},${b})`
  );

  // Prüfe, dass es nicht Dunkelrot (#900000 = RGB(144, 0, 0)) ist
  assert.ok(
    !(r > 100 && g < 100 && b < 100),
    `Farbe sollte nicht Dunkelrot sein mit RGB(${r},${g},${b})`
  );

  // Prüfe, dass es nicht Violett (#9000FF = RGB(144, 0, 255)) ist
  assert.ok(
    !(r > 100 && g < 100 && b > 200),
    `Farbe sollte nicht Violett sein mit RGB(${r},${g},${b})`
  );

  // Prüfe die strikten RGB-Grenzen für helles Pfefferminzgrün
  assert.ok(
    r >= 100 && r <= 200,
    `Rot sollte zwischen 100 und 200 sein für helles Pfefferminzgrün, erhalten: ${r}`
  );
  assert.ok(
    g > 200,
    `Grün sollte über 200 sein für helles Pfefferminzgrün, erhalten: ${g}`
  );
  assert.ok(
    b >= 100 && b <= 200,
    `Blau sollte zwischen 100 und 200 sein für helles Pfefferminzgrün, erhalten: ${b}`
  );
});
