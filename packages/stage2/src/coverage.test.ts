import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

test("[T2-REQ-001] Musterakte 1-2/standardfall durchprüfen und als gedeckt freigeben", () => {
  // Die genaue Musterakte mit allen Daten aus fixtures/1-2/standardfall.json
  // Vertrag GH-4711023, Schadentag 01.11.2026, gemeldet 03.11.2026,
  // Dachziegel beschädigt Auto des Nachbarn Jonas Albers
  const __filename = fileURLToPath(import.meta.url);
  const projectRoot = resolve(__filename, "../../../..");
  const fixtureData = readFileSync(
    resolve(projectRoot, "fixtures/1-2/standardfall.json"),
    "utf-8"
  );
  const claim = JSON.parse(fixtureData) as Claim;

  const result = run(claim);

  // Prüfe den genauen Wert der Entscheidung
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für Standardfall"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );

  // Prüfe dass ein Trace-Eintrag hinzugefügt wurde
  assert.strictEqual(
    result.trace.length,
    2,
    "Trace muss einen neuen Eintrag haben"
  );
  assert.strictEqual(
    result.trace[1].stage,
    2,
    "Neuer Trace-Eintrag muss von Stage 2 sein"
  );
  assert.strictEqual(
    result.trace[1].action,
    "geprüft",
    "Trace-Action muss 'geprüft' sein"
  );
});

test("[T2-REQ-001] Abgewandelte Musterakte: anderes Datum und Auto, dann auch gedeckt", () => {
  // Abgewandelte Kopie der Musterakte mit anderen Daten
  // (anderes Datum, anderer Name, anderer Betrag) um sicherzustellen,
  // dass die Implementierung nicht die Musterakte auswendig kennt
  const claim: Claim = {
    claimId: "SCH-2026-00201",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-10-22T10:30:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-10-22T11:00:00Z",
        action: "erfasst",
        note: "Meldung vollständig.",
      },
    ],
    report: {
      receivedAt: "2026-10-22T10:30:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH 4711023",
        incidentDate: "20.10.2026",
        description:
          "Nachbar bei Sturm verletzt, Auto beschädigt durch herabfallende Dachziegel.",
        claimantName: "Max Müller",
        claimantContact: "max.mueller@example.org",
        claimedAmount: "5000 €",
        damagedItem: "Auto, Baujahr 2023",
      },
    },
    stage1: {
      completedAt: "2026-10-22T11:00:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-10-20",
      reportedAt: "2026-10-22T10:30:00Z",
      damageType: "Sachschaden",
      description:
        "Nachbar bei Sturm verletzt, Auto beschädigt durch herabfallende Dachziegel.",
      claimant: {
        name: "Max Müller",
        contact: "max.mueller@example.org",
      },
      claimedAmount: 5000.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 3,
        label: "Auto",
      },
    },
  };

  const result = run(claim);

  // Prüfe den genauen Wert der Entscheidung
  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein für gültigen Drittschaden innerhalb der Frist"
  );

  // Prüfe dass deductible 250 ist
  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  // Prüfe dass reasoning nicht leer ist
  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );

  // Prüfe dass ein Trace-Eintrag hinzugefügt wurde
  assert.strictEqual(
    result.trace.length,
    2,
    "Trace muss einen neuen Eintrag haben"
  );
  assert.strictEqual(
    result.trace[1].stage,
    2,
    "Neuer Trace-Eintrag muss von Stage 2 sein"
  );
  assert.strictEqual(
    result.trace[1].action,
    "geprüft",
    "Trace-Action muss 'geprüft' sein"
  );
});

test("[T2-REQ-001] Einrichtung des Nachbarn beschädigt (Variante), dann auch gedeckt", () => {
  // Eine weitere Variante des Standardfalls: nicht Fahrzeug, sondern Einrichtung
  // Prüft, dass Einrichtung als Drittschaden gilt
  const claim: Claim = {
    claimId: "SCH-2026-00210",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-09-20T14:00:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-09-20T14:30:00Z",
        action: "erfasst",
        note: "Wasserschaden in Nachbarwohnung, Möbel beschädigt.",
      },
    ],
    report: {
      receivedAt: "2026-09-20T14:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "GH-4711023",
        incidentDate: "18.09.2026",
        description: "Rohrbruch in unserem Keller hat Wasser in die Nachbarwohnung gelassen. Einbauschränke und Böden sind beschädigt.",
        claimantName: "Robert Müller",
        claimantContact: "robert.mueller@example.org",
        claimedAmount: "7500 €",
        damagedItem: "Einbauschränke, Parkett",
      },
    },
    stage1: {
      completedAt: "2026-09-20T14:30:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-09-18",
      reportedAt: "2026-09-20T14:00:00Z",
      damageType: "Sachschaden",
      description: "Rohrbruch in unserem Keller hat Wasser in die Nachbarwohnung gelassen. Einbauschränke und Böden sind beschädigt.",
      claimant: {
        name: "Robert Müller",
        contact: "robert.mueller@example.org",
      },
      claimedAmount: 7500.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        ageYears: 5,
        label: "Einbauschränke und Parkett",
      },
    },
  };

  const result = run(claim);

  assert.strictEqual(
    result.stage2?.coverageDecision,
    "gedeckt",
    "coverageDecision muss 'gedeckt' sein: Einrichtung fremden Eigentums ist Drittschaden"
  );

  assert.strictEqual(
    result.stage2?.deductible,
    250,
    "deductible muss 250 € sein"
  );

  assert.ok(
    result.stage2?.reasoning && result.stage2.reasoning.length > 0,
    "reasoning darf nicht leer sein"
  );
});
