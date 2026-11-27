import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load standard test case as baseline
const standardfallInput: Claim = {
  claimId: "SCH-2026-00101",
  meta: {
    contractVersion: "1.1.0",
    createdAt: "2026-11-03T08:12:00Z",
    currentStage: 3,
    testCase: "Standardfall",
  },
  trace: [
    {
      stage: 1,
      at: "2026-11-03T08:40:00Z",
      action: "erfasst",
      note: "Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor.",
    },
    {
      stage: 2,
      at: "2026-11-04T10:15:00Z",
      action: "geprüft",
      note: "Deckung bestätigt, Selbstbehalt 250 €.",
    },
  ],
  report: {
    receivedAt: "2026-11-03T08:12:00Z",
    channel: "Formular",
    answers: {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description:
        "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
      claimantName: "Jonas Albers",
      claimantContact: "jonas.albers@example.org",
      claimedAmount: "2.340 €",
      costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
      damagedItem: "Auto, Baujahr 2021",
    },
  },
  stage1: {
    completedAt: "2026-11-03T08:40:00Z",
    policyNumber: "GH-4711023",
    incidentDate: "2026-11-01",
    reportedAt: "2026-11-03T08:12:00Z",
    damageType: "Sachschaden",
    description:
      "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
    claimant: {
      name: "Jonas Albers",
      contact: "jonas.albers@example.org",
    },
    claimedAmount: 2340.0,
    costEstimate: 2340.0,
    damagedItem: {
      kind: "Fahrzeug",
      ageYears: 5,
      label: "Auto",
    },
  },
  stage2: {
    completedAt: "2026-11-04T10:15:00Z",
    coverageDecision: "gedeckt",
    reasoning:
      "Vertrag bestand am Schadentag. Ein vom Gebäude herabfallender Dachziegel ist ein typischer Gebäudehaftpflichtschaden gegenüber Dritten.",
    deductible: 250.0,
  },
};

test("[T3-REQ-001] Gegeben Kostenvoranschlag 2.340 € und Selbstbehalt 250 €, wenn bewertet, dann Schadenhöhe 2.090 €", () => {
  const result = run(standardfallInput);

  assert.strictEqual(
    result.stage3?.assessedAmount,
    2090.0,
    "Schadenhöhe sollte 2.090 € betragen"
  );
});

test("[T3-REQ-001] Gegeben Kostenvoranschlag 2.340 € und Selbstbehalt 250 €, wenn bewertet, dann ist die Berechnung dokumentiert", () => {
  const result = run(standardfallInput);

  assert.ok(
    result.stage3?.calculation,
    "Berechnung sollte im stage3-Block dokumentiert sein"
  );
  assert.match(
    result.stage3?.calculation ?? "",
    /2\.340.*250.*2\.090/,
    "Berechnung sollte Kostenvoranschlag, Selbstbehalt und Ergebnis enthalten"
  );
});

test("[T3-REQ-001] Gegeben gedeckter Schaden, wenn bewertet, dann wird Trace-Eintrag hinzugefügt", () => {
  const result = run(standardfallInput);

  const stage3TraceEntry = result.trace.find((entry) => entry.stage === 3);
  assert.ok(stage3TraceEntry, "Trace sollte Eintrag für Stage 3 enthalten");
  assert.strictEqual(
    stage3TraceEntry?.action,
    "bewertet",
    "Trace-Aktion sollte 'bewertet' sein"
  );
});

test("[T3-REQ-001] Gegeben gedeckter Schaden, wenn bewertet, dann aktualisiert sich currentStage", () => {
  const result = run(standardfallInput);

  assert.strictEqual(
    result.meta.currentStage,
    4,
    "currentStage sollte nach der Bewertung auf 4 gesetzt werden"
  );
});

test("[T3-REQ-001] Gegeben anderes Kostenvoranschlag 5.000 € mit Selbstbehalt 500 €, dann Schadenhöhe 4.500 €", () => {
  const alternativeInput: Claim = {
    ...standardfallInput,
    stage1: {
      ...standardfallInput.stage1!,
      costEstimate: 5000.0,
    },
    stage2: {
      ...standardfallInput.stage2!,
      deductible: 500.0,
    },
  };

  const result = run(alternativeInput);

  assert.strictEqual(
    result.stage3?.assessedAmount,
    4500.0,
    "Schadenhöhe sollte 4.500 € betragen (5.000 − 500)"
  );
});

test("[T3-REQ-001] Gegeben completedAt in stage3, dann ist das Feld gesetzt", () => {
  const result = run(standardfallInput);

  assert.ok(
    result.stage3?.completedAt,
    "completedAt sollte in stage3 gesetzt sein"
  );
});
