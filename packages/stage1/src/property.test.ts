import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Helper to create a claim with report data
function createClaimWithReport(
  claimId: string,
  reportedAt: string,
  answers: Record<string, string>
): Claim {
  return {
    claimId,
    meta: {
      contractVersion: "1.1.0",
      createdAt: reportedAt,
      currentStage: 1,
    },
    trace: [],
    report: {
      receivedAt: reportedAt,
      channel: "Formular",
      answers,
    },
  };
}

// T1-REQ-003 Criterion 1: Property manager reports damage (possible property damage case)
test("[T1-REQ-003] Kriterium 1: Hausverwaltung meldet Schaden - Note hinzugefügt", async () => {
  // SCH-2026-00103: GH-4712390 (policyHolder: Heinrich Kramer, propertyManager: Hausverwaltung Kramer & Söhne GbR)
  const claim = createClaimWithReport(
    "SCH-2026-00103",
    "2026-11-05T09:47:00Z",
    {
      policyNumber: "GH-4712390",
      incidentDate: "28.10.2026",
      description: "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
      claimantName: "Hausverwaltung Kramer & Söhne GbR",
      claimantContact: "info@kramer-soehne.example.org",
      claimedAmount: "8.900 €",
      costEstimate: "8.900 € (Angebot Schreinerei Hellwig)",
      damagedItem: "Parkett und Einbauküche, Küche 7 Jahre alt",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Exactly one trace entry with the property damage note
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage must be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be erfasst");
  assert(result.trace[0].note, "trace must have a note");
  assert(result.trace[0].note.includes("Möglicher Eigenschaden"), "note must mention 'Möglicher Eigenschaden'");
  assert(result.trace[0].note.includes("Hausverwaltung des Versicherungsnehmers meldet"), "note must mention 'Hausverwaltung des Versicherungsnehmers meldet'");
});

// T1-REQ-003 Criterion 2: Policyholder reports damage (not a property damage case)
test("[T1-REQ-003] Kriterium 2: Versicherungsnehmer meldet - Note nicht hinzugefügt", async () => {
  // SCH-2026-00101: GH-4711023 (policyHolder: Marta Albrecht, propertyManager: null)
  const claim = createClaimWithReport(
    "SCH-2026-00101",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
      claimantName: "Marta Albrecht",
      claimantContact: "marta.albrecht@example.org",
      claimedAmount: "2.340 €",
      costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
      damagedItem: "Auto, Baujahr 2021",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Exactly one trace entry without the property damage note
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage must be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be erfasst");

  // Note should either not exist or not contain the property damage message
  if (result.trace[0].note) {
    assert(!result.trace[0].note.includes("Möglicher Eigenschaden"), "note must not mention 'Möglicher Eigenschaden' when policyholder reports");
  }
});

// Additional test: Modified claim with property manager to verify logic works with different data
test("[T1-REQ-003] Kriterium 1b: Unterschiedliche Hausverwaltung - Note hinzugefügt", async () => {
  // Using GH-4711587: policyHolder: Wohnungseigentümergemeinschaft Lindenweg 12, propertyManager: Verwaltung Seidel Immobilien
  const claim = createClaimWithReport(
    "SCH-2026-TEST01",
    "2026-11-05T09:47:00Z",
    {
      policyNumber: "GH-4711587",
      incidentDate: "2.11.2026",
      description: "Wasserschaden in der Wohnung",
      claimantName: "Verwaltung Seidel Immobilien",
      claimantContact: "info@seidel-immobilien.example.org",
      damagedItem: "Wohnungsausstattung",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");

  // No error block
  assert(!result.error, "no error block should exist");

  // Trace entry should have the property damage note
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert(result.trace[0].note, "trace must have a note");
  assert(result.trace[0].note.includes("Möglicher Eigenschaden"), "note must mention 'Möglicher Eigenschaden'");
});
