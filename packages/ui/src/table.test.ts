import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Standard case fixture for testing
const standardCaseFixture: Claim = {
  claimId: "SCH-2026-00101",
  meta: {
    contractVersion: "1.1.0",
    createdAt: "2026-11-03T08:12:00Z",
    currentStage: 2,
    testCase: "Standardfall",
  },
  trace: [
    {
      stage: 1,
      at: "2026-11-03T08:40:00Z",
      action: "erfasst",
      note: "Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor.",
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
};

test("[T5-REQ-009] Tabellenübersicht zeigt Vorgänge mit Schadennummer, Anspruchsteller, Schadensart, Stage und Statusmeldung", async () => {
  // T5-REQ-009 Criterion 1: When I open the start page, I see a table overview
  // (not a card view) with one row per claim. Each row shows claim number,
  // claimant, damage type, stage, and status message.
  const html = run(standardCaseFixture);

  // Check that the HTML contains a table structure (not card/grid layout)
  assert.match(html, /<table/i, "HTML must contain a table element");

  // Check that the HTML contains the claim ID
  assert.match(html, /SCH-2026-00101/);

  // Check that the HTML contains the claimant name
  assert.match(html, /Jonas Albers/);

  // Check that the HTML contains the damage type
  assert.match(html, /Sachschaden/);

  // Check that the HTML contains the stage number
  assert.match(html, /2|Stage 2/);

  // Check that the HTML contains a status message
  assert.match(html, /Standardworkflow fortsetzbar|Status|Meldung/);
});

test("[T5-REQ-009] Tabellenübersicht mit abweichenden Daten (Personenschaden, anderer Name)", async () => {
  // Modified copy of the standard case with different values:
  // - Different claimant name (Maria Rossi instead of Jonas Albers)
  // - Different damage type (Personenschaden instead of Sachschaden)
  // - Different claim number (SCH-2026-00102)
  // This verifies that the table displays actual data from the claim, not hardcoded values.
  const modifiedCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00102",
    meta: {
      ...standardCaseFixture.meta,
      currentStage: 1,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
    ],
    report: {
      ...standardCaseFixture.report,
      answers: {
        ...standardCaseFixture.report!.answers,
        policyNumber: "gh 4711028",
        claimantName: "Maria Rossi",
        incidentDate: "4.11.2026",
      },
    },
    stage1: {
      ...standardCaseFixture.stage1!,
      damageType: "Personenschaden",
      claimant: {
        name: "Maria Rossi",
        contact: "maria.rossi@example.org",
      },
    },
  };

  const html = run(modifiedCase);

  // Check that the HTML contains the modified claim ID
  assert.match(html, /SCH-2026-00102/);

  // Check that the HTML contains the modified claimant name
  assert.match(html, /Maria Rossi/);

  // Check that the HTML contains the modified damage type
  assert.match(html, /Personenschaden/);

  // Verify this is not the standard case data
  assert(!html.includes("Jonas Albers"), "HTML must not contain the standard claimant name");
});

test("[T5-REQ-009] Normale Tabellenzeile ohne Rot-Hinterlegung bei SCH-2026-00101 in Stage 2", async () => {
  // T5-REQ-009 Criterion 2: Given a claim SCH-2026-00101 in Stage 2.
  // When I open the start page, then the table row is NOT red highlighted.
  // (This is different from T5-REQ-001 which required red highlighting for rejected cases.
  // This requirement explicitly states no red for regular cases.)
  const html = run(standardCaseFixture);

  // The claim ID must be present in the table
  assert.match(html, /SCH-2026-00101/);

  // The row containing the claim ID must NOT have a red background color in the row itself
  // Check that the specific row does not have background-color: red
  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00101[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with claim number must exist");

  const rowContent = rowMatch[0];

  // The row should NOT have inline style with background-color: red
  assert(
    !rowContent.includes('style="background-color: red') &&
    !rowContent.includes('style="background-color:red') &&
    !rowContent.includes('class="red') &&
    !rowContent.includes('class="bg-red'),
    "Regular table row must not have red background color"
  );
});

test("[T5-REQ-009] Abgelehnter Vorgang hat roten Punkt-Indikator in Spalte, nicht Rot-Hinterlegung", async () => {
  // T5-REQ-009 Criterion 3: Given a rejected claim SCH-2026-00103,
  // claimant Hausverwaltung Kramer & Söhne GbR, damage type Sachschaden, Stage 3.
  // When I open the start page, then the table row is NOT red highlighted,
  // but the last column shows a red dot to indicate that this claim has been rejected.
  const rejectedCase: Claim = {
    claimId: "SCH-2026-00103",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:47:00Z",
      currentStage: 3,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:02:00Z",
        action: "erfasst",
        note: "Möglicher Eigenschaden: Die Hausverwaltung des Versicherungsnehmers meldet.",
      },
      {
        stage: 2,
        at: "2026-11-05T14:45:00Z",
        action: "geprüft",
        note: "Keine Deckung: Eigenschaden.",
      },
      {
        stage: 3,
        at: "2026-11-05T15:10:00Z",
        action: "bewertet",
        note: "Keine Bewertung mangels Deckung.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T09:47:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "28.10.2026",
        description:
          "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
        claimantName: "Hausverwaltung Kramer & Söhne GbR",
        claimantContact: "info@kramer-soehne.example.org",
        claimedAmount: "8.900 €",
        costEstimate: "8.900 € (Angebot Schreinerei Hellwig)",
        damagedItem: "Parkett und Einbauküche, Küche 7 Jahre alt",
      },
    },
    stage1: {
      completedAt: "2026-11-05T10:02:00Z",
      policyNumber: "GH-4712390",
      incidentDate: "2026-10-28",
      reportedAt: "2026-11-05T09:47:00Z",
      damageType: "Sachschaden",
      description:
        "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
      claimant: {
        name: "Hausverwaltung Kramer & Söhne GbR",
        contact: "info@kramer-soehne.example.org",
      },
      claimedAmount: 8900.0,
      costEstimate: 8900.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        ageYears: 7,
        label: "Einbauküche und Parkett",
      },
    },
    stage2: {
      completedAt: "2026-11-05T14:45:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning:
        "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
      deductible: 250.0,
    },
    stage3: {
      completedAt: "2026-11-05T15:10:00Z",
      assessedAmount: 0.0,
      calculation: "Keine Bewertung mangels Deckung.",
      provisional: false,
    },
    error: {
      stage: 2,
      code: "KEINE_DECKUNG",
      message:
        "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
    },
  };

  const html = run(rejectedCase);

  // Verify the claim ID and claimant name are present
  // Note: & in HTML is encoded as &amp;
  assert.match(html, /SCH-2026-00103/);
  assert.match(html, /Hausverwaltung Kramer &(?:amp;)? Söhne GbR/);

  // Verify the damage type and stage
  assert.match(html, /Sachschaden/);
  assert.match(html, /Stage 3/);

  // Find the row with this claim and verify it does NOT have red background
  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00103[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with rejected claim must exist");

  const rowContent = rowMatch[0];

  // The row itself should NOT have red highlighting
  assert(
    !rowContent.includes('style="background-color: red') &&
    !rowContent.includes('style="background-color:red') &&
    !rowContent.includes('class="red') &&
    !rowContent.includes('class="bg-red'),
    "Rejected table row must not have red background color in the row"
  );

  // The last column (or the row's last cell) should contain a red dot indicator
  // A red dot can be represented as: • (bullet), ● (filled circle), or similar with red color
  // Check for patterns like: <span style="color: red">●</span> or similar
  assert(
    html.includes("●") ||
    html.includes("•") ||
    html.includes("🔴") ||
    html.match(/red.*(?:●|•|circle|dot|indicator)/i) ||
    html.match(/<[^>]*style="[^"]*color:\s*red[^"]*"[^>]*>[\s\S]*?(?:●|•)<\//) ||
    html.match(/<td[^>]*style="[^"]*color:\s*red/),
    "Last column or cell must contain a red dot indicator for rejected claim"
  );
});

test("[T5-REQ-009] Tabelle mit mehreren Vorgängen zeigt alle Zeilen", async () => {
  // T5-REQ-009 Criterion 1: Given all cases from sample records.
  // When I open the start page, then I see a table overview with one row per claim.
  // This test verifies that an array of multiple claims renders all rows.
  const standardCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00101",
  };

  const secondCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00102",
    meta: {
      ...standardCaseFixture.meta,
      currentStage: 1,
    },
    stage1: {
      ...standardCaseFixture.stage1!,
      claimant: {
        name: "Maria Rossi",
        contact: "maria.rossi@example.org",
      },
    },
  };

  const html = run([standardCase, secondCase]);

  // Verify that the table contains both claim IDs
  assert.match(html, /SCH-2026-00101/);
  assert.match(html, /SCH-2026-00102/);

  // Verify that both claimants are shown
  assert.match(html, /Jonas Albers/);
  assert.match(html, /Maria Rossi/);

  // Count table rows - should have 2 rows for 2 claims
  const tableRowMatches = html.match(/<tr/g);
  assert(tableRowMatches && tableRowMatches.length >= 2, "Table must have at least 2 rows for 2 claims");
});

test("[T5-REQ-009] Rote Punkte erscheinen nur bei abgelehnten Vorgängen, nicht bei normalen", async () => {
  // Additional test to ensure red dots appear only for rejected claims.
  // This addresses the gap mentioned in requirements.md about red dots only appearing
  // for rejected cases.
  const normalCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00101",
  };

  const rejectedCase: Claim = {
    claimId: "SCH-2026-00103",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:47:00Z",
      currentStage: 3,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 2,
        at: "2026-11-05T14:45:00Z",
        action: "geprüft",
        note: "Keine Deckung: Eigenschaden.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T09:47:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712390",
        incidentDate: "28.10.2026",
        description: "Rohrbruch",
        claimantName: "Hausverwaltung Kramer & Söhne GbR",
        claimantContact: "info@kramer-soehne.example.org",
        claimedAmount: "8.900 €",
        costEstimate: "8.900 €",
        damagedItem: "Parkett",
      },
    },
    stage1: {
      completedAt: "2026-11-05T10:02:00Z",
      policyNumber: "GH-4712390",
      incidentDate: "2026-10-28",
      reportedAt: "2026-11-05T09:47:00Z",
      damageType: "Sachschaden",
      description: "Rohrbruch",
      claimant: {
        name: "Hausverwaltung Kramer & Söhne GbR",
        contact: "info@kramer-soehne.example.org",
      },
      claimedAmount: 8900.0,
      costEstimate: 8900.0,
      damagedItem: {
        kind: "Einrichtungsgegenstand",
        ageYears: 7,
        label: "Parkett",
      },
    },
    stage2: {
      completedAt: "2026-11-05T14:45:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Eigenschaden.",
      deductible: 250.0,
    },
  };

  const html = run([normalCase, rejectedCase]);

  // Find rows for both claims
  const normalRow = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00101[\s\S]*?<\/tr>/);
  const rejectedRow = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00103[\s\S]*?<\/tr>/);

  assert(normalRow, "Normal case row must exist");
  assert(rejectedRow, "Rejected case row must exist");

  // The normal case row should NOT have a red dot
  const normalRowContent = normalRow[0];
  // Count red dots - there should be none before the rejected case row
  const normalDots = (normalRowContent.match(/●/g) || []).length;
  assert.equal(normalDots, 0, "Normal case row must not have a red dot");

  // The rejected case row MUST have a red dot
  const rejectedRowContent = rejectedRow[0];
  assert(
    rejectedRowContent.includes("●") ||
    rejectedRowContent.match(/color:\s*red.*●/i),
    "Rejected case row must have a red dot in the last column"
  );
});
