import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

test("[T2-REQ-001] Vertrag bestand, Drittschaden, Meldung zeitnah, dann gedeckt", () => {
  // Abgewandelte Kopie der Musterakte mit anderen Daten
  // (anderes Datum, anderer Betrag) um sicherzustellen,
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
