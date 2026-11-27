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

// Criterion 1: Standard case with all required and some optional fields (SCH-2026-00101)
test("[T1-REQ-001] Kriterium 1: Standardfall - alle Pflichtangaben und Dauerauftrag angelegt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00101",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
      claimantName: "Jonas Albers",
      damagedItem: "Auto, Baujahr 2021",
      claimedAmount: "2.340 €",
      costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
      claimantContact: "jonas.albers@example.org",
    }
  );

  const result = run(claim);

  // Should create stage1 block
  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.damageType, "Sachschaden", "damageType must be Sachschaden");
  assert.equal(result.stage1.policyNumber, "GH-4711023", "policyNumber must be normalized to GH-4711023");
  assert.equal(result.stage1.incidentDate, "2026-11-01", "incidentDate must be in ISO format 2026-11-01");

  // No error block
  assert(!result.error, "no error block should exist");

  // Exactly one trace entry with stage 1 and action erfasst
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].stage, 1, "trace stage must be 1");
  assert.equal(result.trace[0].action, "erfasst", "trace action must be erfasst");

  // currentStage must be 2
  assert.equal(result.meta.currentStage, 2, "currentStage must be 2");
});

// Criterion 2a: Damage type inferred from injury (SCH-2026-00102, Grenzfall - Personenschaden)
test("[T1-REQ-001] Kriterium 2a: Personenschaden-Erkennung aus Verletzung (Grenzfall)", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00102",
    "2026-11-04T14:05:00Z",
    {
      policyNumber: "GH4711587",
      incidentDate: "19.12.2025",
      description: "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen. Der Winterdienst war laut Mietvertrag an die Mieter im Erdgeschoss übertragen. Der Anwalt des Zustellers meldet sich erst jetzt.",
      claimantName: "Emre Yıldız",
      injury: "Handgelenk gebrochen",
      claimantContact: "Kanzlei Vogt, kanzlei.vogt@example.org",
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.damageType, "Personenschaden", "damageType must be Personenschaden when injury is present");
  assert(!result.error, "no error block should exist");
});

// Criterion 2b: Personenschaden takes precedence over Sachschaden
test("[T1-REQ-001] Kriterium 2b: Personenschaden hat Vorrang vor Sachschaden", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST01",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "GH-4711023",
      incidentDate: "1.11.2026",
      description: "Person verletzt und Sachschaden",
      claimantName: "Test Person",
      injury: "Kopfverletzung",
      damagedItem: "Auto",
      damageType: "Sachschaden", // Explicit Sachschaden but injury present
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.damageType, "Personenschaden", "Personenschaden must take precedence even when Sachschaden is stated");
  assert(!result.error, "no error block should exist");
});

// Criterion 3: Missing damage type (no damageType, injury, or damagedItem)
test("[T1-REQ-001] Kriterium 3: Fehlende Schadensart führt zu Abbruch", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST02",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel gelöst.",
      claimantName: "Jonas Albers",
      // No damageType, no injury, no damagedItem
    }
  );

  const result = run(claim);

  // Must have error block with UNVOLLSTAENDIGE_MELDUNG
  assert(result.error, "error block must be set");
  assert.equal(result.error.stage, 1, "error stage must be 1");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(result.error.message.includes("Schadensart"), "error message must mention Schadensart");

  // No stage1 block
  assert(!result.stage1, "stage1 block must not be created");

  // One trace entry with action abgebrochen
  assert.equal(result.trace.length, 1, "must have exactly one trace entry");
  assert.equal(result.trace[0].action, "abgebrochen", "trace action must be abgebrochen");

  // currentStage must remain 1
  assert.equal(result.meta.currentStage, 1, "currentStage must remain 1");
});

// Criterion 4a: Missing policyNumber
test("[T1-REQ-001] Kriterium 4a: Fehlende Versicherungsscheinnummer führt zu Abbruch", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST03",
    "2026-11-03T08:12:00Z",
    {
      // Missing policyNumber
      incidentDate: "1.11.2026",
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(result.error.message.includes("Versicherungsscheinnummer") || result.error.message.includes("policyNumber"), "error message must name the missing field");
  assert(!result.stage1, "stage1 block must not be created");
  assert.equal(result.meta.currentStage, 1, "currentStage must remain 1");
});

// Criterion 4b: Missing incidentDate
test("[T1-REQ-001] Kriterium 4b: Fehlender Schadentag führt zu Abbruch", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST04",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      // Missing incidentDate
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(result.error.message.includes("Schadentag") || result.error.message.includes("incidentDate"), "error message must mention Schadentag");
  assert(!result.stage1, "stage1 block must not be created");
});

// Criterion 4c: Missing description
test("[T1-REQ-001] Kriterium 4c: Fehlender Hergang führt zu Abbruch", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST05",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      // Missing description
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(!result.stage1, "stage1 block must not be created");
});

// Criterion 4d: Missing claimantName
test("[T1-REQ-001] Kriterium 4d: Fehlender Anspruchsteller-Name führt zu Abbruch", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST06",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Schaden am Auto",
      // Missing claimantName
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(result.error.message.includes("Anspruchsteller") || result.error.message.includes("claimantName"), "error message must mention missing field");
  assert(!result.stage1, "stage1 block must not be created");
});

// Criterion 5a: Empty string
test("[T1-REQ-001] Kriterium 5a: Leerer String wird als fehlend behandelt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST07",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "", // Empty string
      incidentDate: "1.11.2026",
      description: "Schaden",
      claimantName: "Test",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set for empty string");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(!result.stage1, "stage1 block must not be created");
});

// Criterion 5b: Whitespace-only string
test("[T1-REQ-001] Kriterium 5b: Nur Leerzeichen wird als fehlend behandelt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST08",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "GH-4711023",
      incidentDate: "1.11.2026",
      description: "   ", // Whitespace only
      claimantName: "Test",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set for whitespace-only string");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(!result.stage1, "stage1 block must not be created");
});

// Criterion 6a: German date format DD.MM.YYYY
test("[T1-REQ-001] Kriterium 6a: Deutsches Datumsformat DD.MM.YYYY wird akzeptiert", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST09",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026", // DD.MM.YYYY
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.incidentDate, "2026-11-01", "German date format must be converted to ISO 2026-11-01");
  assert(!result.error, "no error block should exist");
});

// Criterion 6b: German date format with 2-digit year
test("[T1-REQ-001] Kriterium 6b: Deutsches Datumsformat DD.MM.YY wird akzeptiert", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST10",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "01.11.26", // DD.MM.YY (2-digit year)
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.incidentDate, "2026-11-01", "2-digit year format must be converted to ISO 2026-11-01");
  assert(!result.error, "no error block should exist");
});

// Criterion 6c: ISO date format
test("[T1-REQ-001] Kriterium 6c: ISO-Datumsformat wird akzeptiert", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST11",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "2026-11-01", // ISO format
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert.equal(result.stage1.incidentDate, "2026-11-01", "ISO date format must be preserved");
  assert(!result.error, "no error block should exist");
});

// Criterion 7a: Unreadable date like "gestern"
test("[T1-REQ-001] Kriterium 7a: Unlesbare Datumsangabe (gestern) wird abgelehnt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST12",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "gestern", // Unreadable date
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(result.error.message.includes("Schadentag"), "error message must mention Schadentag");
  assert(!result.stage1, "stage1 block must not be created");
  assert.equal(result.trace[result.trace.length - 1].action, "abgebrochen", "trace must show abgebrochen");
});

// Criterion 7b: Invalid date that doesn't exist (31.02.2026)
test("[T1-REQ-001] Kriterium 7b: Ungültiges Datum (31.02.2026) wird abgelehnt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST13",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "31.02.2026", // Invalid date (Feb 31st)
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNVOLLSTAENDIGE_MELDUNG", "error code must be UNVOLLSTAENDIGE_MELDUNG");
  assert(result.error.message.includes("Schadentag"), "error message must mention Schadentag");
  assert(!result.stage1, "stage1 block must not be created");
});

// Criterion 8: Date after report date (future date)
test("[T1-REQ-001] Kriterium 8: Schadentag nach Meldung wird abgelehnt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-TEST14",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "4.11.2026", // After report date (3.11.2026)
      description: "Schaden am Auto",
      claimantName: "Jonas Albers",
      damagedItem: "Auto",
    }
  );

  const result = run(claim);

  assert(result.error, "error block must be set");
  assert.equal(result.error.code, "UNGUELTIGER_SCHADENTAG", "error code must be UNGUELTIGER_SCHADENTAG");
  assert(!result.stage1, "stage1 block must not be created");
  assert.equal(result.trace[result.trace.length - 1].action, "abgebrochen", "trace must show abgebrochen");
  assert.equal(result.meta.currentStage, 1, "currentStage must remain 1");
});

// Criterion 9: Optional fields captured
test("[T1-REQ-001] Kriterium 9: Optionale Angaben werden erfasst", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00101",
    "2026-11-03T08:12:00Z",
    {
      policyNumber: "gh 4711023",
      incidentDate: "1.11.2026",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
      claimantName: "Jonas Albers",
      damagedItem: "Auto, Baujahr 2021",
      claimedAmount: "2.340 €",
      costEstimate: "2.340,00 € (Kostenvoranschlag Autohaus Brandt)",
      claimantContact: "jonas.albers@example.org",
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must exist");
  assert.equal(result.stage1.claimedAmount, 2340.0, "claimedAmount must be parsed to 2340.0");
  assert.equal(result.stage1.costEstimate, 2340.0, "costEstimate must be parsed to 2340.0");
  assert(result.stage1.claimant.contact, "contact must be captured");
  assert.equal(result.stage1.claimant.contact, "jonas.albers@example.org", "contact must be correct");
  assert(result.stage1.damagedItem, "damagedItem must exist");
  assert.equal(result.stage1.damagedItem.kind, "Fahrzeug", "damagedItem.kind must be Fahrzeug");
  assert(!result.error, "no error block should exist");
});

// Criterion 10: No optional fields still creates stage1 with isComplete = true
test("[T1-REQ-001] Kriterium 10: Ohne optionale Angaben wird Vorgang angelegt", async () => {
  const claim = createClaimWithReport(
    "SCH-2026-00102",
    "2026-11-04T14:05:00Z",
    {
      policyNumber: "GH4711587",
      incidentDate: "19.12.2025",
      description: "Ein Paketzusteller ist im letzten Winter auf dem vereisten Gehweg vor dem Haus gestürzt und hat sich das Handgelenk gebrochen.",
      claimantName: "Emre Yıldız",
      injury: "Handgelenk gebrochen",
      // No claimedAmount, costEstimate, damagedItem contact info
    }
  );

  const result = run(claim);

  assert(result.stage1, "stage1 block must be created");
  assert(!result.stage1.claimedAmount, "claimedAmount should not be present");
  assert(!result.stage1.costEstimate, "costEstimate should not be present");
  assert(!result.error, "no error block should exist");
  assert.equal(result.meta.currentStage, 2, "currentStage must be 2");
});
