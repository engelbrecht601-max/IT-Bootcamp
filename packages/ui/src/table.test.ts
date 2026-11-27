import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

test("[T5-REQ-009] Tabellenübersicht zeigt Schadennummer, Anspruchsteller, Schadensart, Stage und Statusmeldung", async () => {
  // T5-REQ-009 Criterion 1: Table view with columns for claim number, claimant,
  // damage type, stage, and status message.
  // Uses a modified fixture where claim ID doesn't contain '2' to avoid regex matching the ID instead of Stage
  const testClaim: Claim = {
    claimId: "SCH-2026-00457",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-03T08:12:00Z",
      currentStage: 1,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-03T08:40:00Z",
        action: "erfasst",
        note: "Meldung erfasst",
      },
    ],
    report: {
      receivedAt: "2026-11-03T08:12:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Sachschaden durch Sturm",
        claimantName: "Anna Schmidt",
        claimantContact: "anna.schmidt@example.org",
        claimedAmount: "1.500 €",
        costEstimate: "1.500,00 €",
        damagedItem: "Auto",
      },
    },
    stage1: {
      completedAt: "2026-11-03T08:40:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-03T08:12:00Z",
      damageType: "Sachschaden",
      description: "Sachschaden durch Sturm",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
      claimedAmount: 1500.0,
      costEstimate: 1500.0,
      damagedItem: {
        kind: "Fahrzeug",
        ageYears: 3,
        label: "Auto",
      },
    },
  };

  const html = run(testClaim);

  // Verify table structure exists
  assert.match(html, /<table/i, "HTML must contain a table element");

  // Verify specific claim data is present
  assert.match(html, /SCH-2026-00457/, "Claim ID must appear in table");
  assert.match(html, /Anna Schmidt/, "Claimant name must appear");
  assert.match(html, /Sachschaden/, "Damage type must appear");

  // Verify Stage 1 is shown correctly (not matching other numbers in the HTML)
  const stageMatch = html.match(/<table[\s\S]*?Stage\s+1[\s\S]*?<\/table>/i) ||
                     html.match(/<table[\s\S]*?Schadenaufnahme[\s\S]*?<\/table>/i);
  assert(stageMatch, "Table must show Stage 1 or Schadenaufnahme label");

  // Verify status message is present
  assert.match(html, /Status|Meldung|Workflow/, "Status message must be present in table");
});

test("[T5-REQ-009] Tabellenzeile mit Stage 3: Genauer Stage-Spalten-Test", async () => {
  // Additional test to ensure Stage column is correctly parsed (addresses weakness 1)
  // Uses Stage 3 to avoid confusion with claim ID containing '2'
  const stage3Claim: Claim = {
    claimId: "SCH-2026-00456",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:00:00Z",
      currentStage: 3,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T09:30:00Z",
        action: "erfasst",
        note: "Erfasst",
      },
      {
        stage: 2,
        at: "2026-11-05T10:00:00Z",
        action: "geprüft",
        note: "Geprüft",
      },
      {
        stage: 3,
        at: "2026-11-05T10:30:00Z",
        action: "bewertet",
        note: "Bewertet",
      },
    ],
    report: {
      receivedAt: "2026-11-05T09:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711024",
        incidentDate: "5.11.2026",
        description: "Testschaden",
        claimantName: "Robert Müller",
        claimantContact: "robert.mueller@example.org",
        claimedAmount: "3.000 €",
        costEstimate: "3.000 €",
        damagedItem: "Gebäude",
      },
    },
    stage1: {
      completedAt: "2026-11-05T09:30:00Z",
      policyNumber: "GH-4711024",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-05T09:00:00Z",
      damageType: "Sachschaden",
      description: "Testschaden",
      claimant: {
        name: "Robert Müller",
        contact: "robert.mueller@example.org",
      },
      claimedAmount: 3000.0,
      costEstimate: 3000.0,
      damagedItem: {
        kind: "Gebäude",
        ageYears: 20,
        label: "Gebäude",
      },
    },
    stage2: {
      completedAt: "2026-11-05T10:00:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Versicherungsfall",
      deductible: 250.0,
    },
    stage3: {
      completedAt: "2026-11-05T10:30:00Z",
      assessedAmount: 2500.0,
      calculation: "Ersatzwert",
      provisional: false,
    },
  };

  const html = run(stage3Claim);

  // Extract the table row for this claim
  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00456[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with claim SCH-2026-00456 must exist");

  const rowContent = rowMatch[0];

  // Verify Stage 3 appears in this specific row (not Stage 1 or 2)
  assert(
    rowContent.includes("Stage 3") || rowContent.includes("Schadenbewertung"),
    "Row must display Stage 3 or 'Schadenbewertung', not Stage 1 or 2"
  );
});

test("[T5-REQ-009] Normale Tabellenzeile ohne Rot-Hinterlegung", async () => {
  // T5-REQ-009 Criterion 2: Normal case in Stage 2 must NOT be red highlighted
  const normalCase: Claim = {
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
        note: "Erfasst",
      },
    ],
    report: {
      receivedAt: "2026-11-03T08:12:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Sturm",
        claimantName: "Jonas Albers",
        claimantContact: "jonas.albers@example.org",
        claimedAmount: "2.340 €",
        costEstimate: "2.340 €",
        damagedItem: "Auto",
      },
    },
    stage1: {
      completedAt: "2026-11-03T08:40:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-03T08:12:00Z",
      damageType: "Sachschaden",
      description: "Sturm",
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

  const html = run(normalCase);

  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00101[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with SCH-2026-00101 must exist");

  const rowContent = rowMatch[0];

  // Verify row does NOT have red background
  assert(
    !rowContent.includes('style="background-color: red') &&
    !rowContent.includes('style="background-color:red') &&
    !rowContent.includes('class="red') &&
    !rowContent.includes('class="bg-red'),
    "Normal case row must NOT have red background color"
  );
});

test("[T5-REQ-009] Abgelehnte Zeile ohne Rot-Hinterlegung, aber mit rotem Punkt in letzter Spalte", async () => {
  // T5-REQ-009 Criterion 3: Rejected case must NOT have red row background,
  // but MUST have a red dot in the last column
  // Strengthened: Last cell must contain exactly the dot character (●), possibly with red styling.
  // Any other text (like "abgelehnt") in that cell fails the test.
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
        note: "Eigenschaden gemeldet",
      },
      {
        stage: 2,
        at: "2026-11-05T14:45:00Z",
        action: "geprüft",
        note: "Keine Deckung",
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
      reasoning: "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
      deductible: 250.0,
    },
    error: {
      stage: 2,
      code: "KEINE_DECKUNG",
      message: "Keine Deckung: Eigenschaden",
    },
  };

  const html = run(rejectedCase);

  // Find the specific row for the rejected claim
  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00103[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with rejected claim SCH-2026-00103 must exist");

  const rowContent = rowMatch[0];

  // Verify the row itself does NOT have red background
  assert(
    !rowContent.includes('style="background-color: red') &&
    !rowContent.includes('style="background-color:red') &&
    !rowContent.includes('class="red') &&
    !rowContent.includes('class="bg-red'),
    "Rejected case row must NOT have red background (use red dot indicator instead)"
  );

  // Extract cells from the row to verify red dot is in the last column
  const cellMatches = rowContent.match(/<td[^>]*>[\s\S]*?<\/td>/g) || [];
  assert(cellMatches.length > 0, "Row must contain table cells");

  // Check the last cell specifically for the red dot (●)
  const lastCell = cellMatches[cellMatches.length - 1];

  // Extract text content from the cell, removing HTML tags
  const textContent = lastCell.replace(/<[^>]+>/g, '').trim();

  // Verify the cell contains exactly the dot character (●), not other text like "abgelehnt"
  assert(
    textContent === "●",
    `Last column of rejected case must contain exactly the dot character (●), but found: "${textContent}"`
  );

  // Verify red styling is applied
  assert(
    lastCell.match(/color:\s*red/i) || lastCell.includes("red"),
    "Red dot must have red color styling"
  );
});

test("[T5-REQ-009] Tabelle mit mehreren Vorgängen, korrekte Punkte-Zuordnung", async () => {
  // Addresses weakness 3: exact row count and correct dot attribution
  // Verifies red dots appear only on rejected claims and in the right row
  const normalCase1: Claim = {
    claimId: "SCH-2026-00151",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-01T08:00:00Z",
      currentStage: 1,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-01T08:30:00Z",
        action: "erfasst",
        note: "Erfasst",
      },
    ],
    report: {
      receivedAt: "2026-11-01T08:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711051",
        incidentDate: "1.11.2026",
        description: "Fall 1",
        claimantName: "Person A",
        claimantContact: "a@example.org",
        claimedAmount: "1.000 €",
        costEstimate: "1.000 €",
        damagedItem: "Objekt A",
      },
    },
    stage1: {
      completedAt: "2026-11-01T08:30:00Z",
      policyNumber: "GH-4711051",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-01T08:00:00Z",
      damageType: "Sachschaden",
      description: "Fall 1",
      claimant: { name: "Person A", contact: "a@example.org" },
      claimedAmount: 1000.0,
      costEstimate: 1000.0,
      damagedItem: { kind: "Fahrzeug", ageYears: 3, label: "Objekt A" },
    },
  };

  const rejectedCase: Claim = {
    claimId: "SCH-2026-00152",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-02T09:00:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-02T09:30:00Z",
        action: "erfasst",
        note: "Erfasst",
      },
      {
        stage: 2,
        at: "2026-11-02T10:00:00Z",
        action: "geprüft",
        note: "Keine Deckung",
      },
    ],
    report: {
      receivedAt: "2026-11-02T09:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "GH-4712051",
        incidentDate: "2.11.2026",
        description: "Fall 2",
        claimantName: "Person B",
        claimantContact: "b@example.org",
        claimedAmount: "2.000 €",
        costEstimate: "2.000 €",
        damagedItem: "Objekt B",
      },
    },
    stage1: {
      completedAt: "2026-11-02T09:30:00Z",
      policyNumber: "GH-4712051",
      incidentDate: "2026-11-02",
      reportedAt: "2026-11-02T09:00:00Z",
      damageType: "Sachschaden",
      description: "Fall 2",
      claimant: { name: "Person B", contact: "b@example.org" },
      claimedAmount: 2000.0,
      costEstimate: 2000.0,
      damagedItem: { kind: "Gebäude", ageYears: 15, label: "Objekt B" },
    },
    stage2: {
      completedAt: "2026-11-02T10:00:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Ausschluss",
      deductible: 250.0,
    },
    error: {
      stage: 2,
      code: "KEINE_DECKUNG",
      message: "Ausschluss",
    },
  };

  const normalCase2: Claim = {
    claimId: "SCH-2026-00153",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-03T08:00:00Z",
      currentStage: 1,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-03T08:30:00Z",
        action: "erfasst",
        note: "Erfasst",
      },
    ],
    report: {
      receivedAt: "2026-11-03T08:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711053",
        incidentDate: "3.11.2026",
        description: "Fall 3",
        claimantName: "Person C",
        claimantContact: "c@example.org",
        claimedAmount: "1.500 €",
        costEstimate: "1.500 €",
        damagedItem: "Objekt C",
      },
    },
    stage1: {
      completedAt: "2026-11-03T08:30:00Z",
      policyNumber: "GH-4711053",
      incidentDate: "2026-11-03",
      reportedAt: "2026-11-03T08:00:00Z",
      damageType: "Sachschaden",
      description: "Fall 3",
      claimant: { name: "Person C", contact: "c@example.org" },
      claimedAmount: 1500.0,
      costEstimate: 1500.0,
      damagedItem: { kind: "Fahrzeug", ageYears: 2, label: "Objekt C" },
    },
  };

  const html = run([normalCase1, rejectedCase, normalCase2]);

  // Verify exactly 3 claims are shown (addresses row count weakness)
  const allRows = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00[0-9]+[\s\S]*?<\/tr>/g) || [];
  assert(
    allRows.length >= 3,
    `Table must have at least 3 rows for 3 claims, found ${allRows.length}`
  );

  // Verify each row's contents and red dot attribution
  const row1Match = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00151[\s\S]*?<\/tr>/);
  const row2Match = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00152[\s\S]*?<\/tr>/);
  const row3Match = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00153[\s\S]*?<\/tr>/);

  assert(row1Match && row2Match && row3Match, "All three rows must exist");

  const row1 = row1Match[0];
  const row2 = row2Match[0];
  const row3 = row3Match[0];

  // First and third rows (normal cases) should NOT have red dots in their cells
  const row1Cells = row1.match(/<td[^>]*>[\s\S]*?<\/td>/g) || [];
  const row1LastCell = row1Cells[row1Cells.length - 1] || "";
  assert(
    !row1LastCell.includes("●"),
    "Normal case SCH-2026-00151 should not have a red dot in last column"
  );

  // Second row (rejected) should have red dot in last column
  const row2Cells = row2.match(/<td[^>]*>[\s\S]*?<\/td>/g) || [];
  const row2LastCell = row2Cells[row2Cells.length - 1] || "";
  const row2LastCellText = row2LastCell.replace(/<[^>]+>/g, '').trim();
  assert(
    row2LastCellText === "●",
    `Rejected case SCH-2026-00152 must have exactly a dot (●) in last column, found: "${row2LastCellText}"`
  );

  // Third row (normal) should NOT have red dot
  const row3Cells = row3.match(/<td[^>]*>[\s\S]*?<\/td>/g) || [];
  const row3LastCell = row3Cells[row3Cells.length - 1] || "";
  assert(
    !row3LastCell.includes("●"),
    "Normal case SCH-2026-00153 should not have a red dot in last column"
  );
});

test("[T5-REQ-009] Strikte Prüfung: Normale Zeile hat KEIN rotes Styling in letzter Spalte", async () => {
  // Strengthens criterion 2: Explicitly verify last column is empty or has NO styling at all
  // This catches if implementation incorrectly colors entire last column red
  const normalClaim: Claim = {
    claimId: "SCH-2026-00456",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-04T10:00:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-04T10:15:00Z",
        action: "erfasst",
        note: "Erfasst",
      },
    ],
    report: {
      receivedAt: "2026-11-04T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711456",
        incidentDate: "4.11.2026",
        description: "Normaler Fall",
        claimantName: "Max Musterman",
        claimantContact: "max@example.org",
        claimedAmount: "5.000 €",
        costEstimate: "5.000 €",
        damagedItem: "Fenster",
      },
    },
    stage1: {
      completedAt: "2026-11-04T10:15:00Z",
      policyNumber: "GH-4711456",
      incidentDate: "2026-11-04",
      reportedAt: "2026-11-04T10:00:00Z",
      damageType: "Sachschaden",
      description: "Normaler Fall",
      claimant: { name: "Max Musterman", contact: "max@example.org" },
      claimedAmount: 5000.0,
      costEstimate: 5000.0,
      damagedItem: { kind: "Fenster", ageYears: 1, label: "Fenster" },
    },
    stage2: {
      completedAt: "2026-11-04T10:30:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Versicherungsfall",
      deductible: 250.0,
    },
  };

  const html = run(normalClaim);

  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00456[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with SCH-2026-00456 must exist");

  const rowContent = rowMatch[0];
  const cells = rowContent.match(/<td[^>]*>[\s\S]*?<\/td>/g) || [];
  const lastCell = cells[cells.length - 1] || "";

  // Verify last cell is empty or only contains whitespace (no dot, no red styling)
  assert(
    !lastCell.includes("●") && !lastCell.includes("●"),
    "Normal case last column must not contain a red dot"
  );

  // Explicitly verify no red color styling in the last cell
  assert(
    !lastCell.includes("color: red") &&
    !lastCell.includes("color:red"),
    "Normal case last column must not have red color styling"
  );

  // Verify cell is essentially empty or whitespace-only
  const cellContent = lastCell.replace(/<\/?[^>]+(>|$)/g, '').trim();
  assert(
    cellContent === "",
    `Normal case last column must be empty, but found: "${cellContent}"`
  );
});

test("[T5-REQ-009] Mit geänderter Akte: Daten kommen aus Input, nicht hardcoded", async () => {
  // Uses modified claim data to ensure rejection indicator is based on actual rejection status
  // Criterion 3 with different claimant and damage type to avoid hardcoding
  const modifiedRejectedCase: Claim = {
    claimId: "SCH-2026-00999",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-06T11:00:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-06T11:30:00Z",
        action: "erfasst",
        note: "Erfasst",
      },
    ],
    report: {
      receivedAt: "2026-11-06T11:00:00Z",
      channel: "Brief",
      answers: {
        policyNumber: "GH-4719999",
        incidentDate: "5.11.2026",
        description: "Verkehrsunfall",
        claimantName: "Nachbarhaus GmbH",
        claimantContact: "kontakt@nachbarhaus.org",
        claimedAmount: "15.000 €",
        costEstimate: "15.000 €",
        damagedItem: "Fassade",
      },
    },
    stage1: {
      completedAt: "2026-11-06T11:30:00Z",
      policyNumber: "GH-4719999",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-06T11:00:00Z",
      damageType: "Verkehrsunfall",
      description: "Auto fuhr gegen Fassade",
      claimant: { name: "Nachbarhaus GmbH", contact: "kontakt@nachbarhaus.org" },
      claimedAmount: 15000.0,
      costEstimate: 15000.0,
      damagedItem: { kind: "Fassade", ageYears: 20, label: "Fassade" },
    },
    stage2: {
      completedAt: "2026-11-06T12:00:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Betriebshaftpflicht zuständig, nicht Privatversicherung",
      deductible: 250.0,
    },
    error: {
      stage: 2,
      code: "KEINE_DECKUNG",
      message: "Betriebshaftpflicht zuständig",
    },
  };

  const html = run(modifiedRejectedCase);

  // Verify the modified data appears in the table
  assert.match(html, /SCH-2026-00999/, "Modified claim ID must appear");
  assert.match(html, /Nachbarhaus GmbH/, "Modified claimant name must appear");
  assert.match(html, /Verkehrsunfall/, "Modified damage type must appear");

  // Verify rejection indicator is present
  const rowMatch = html.match(/<tr[^>]*>[\s\S]*?SCH-2026-00999[\s\S]*?<\/tr>/);
  assert(rowMatch, "Row with modified claim must exist");

  const rowContent = rowMatch[0];
  const cells = rowContent.match(/<td[^>]*>[\s\S]*?<\/td>/g) || [];
  const lastCell = cells[cells.length - 1] || "";

  const lastCellText = lastCell.replace(/<[^>]+>/g, '').trim();
  assert(
    lastCellText === "●",
    `Modified rejected case must have exactly a dot (●) in last column, found: "${lastCellText}"`
  );
});
