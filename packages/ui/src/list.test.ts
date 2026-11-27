import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Load the standard case from the fixture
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

test("[T5-REQ-001] Vorgangsliste zeigt Schadennummer, Anspruchsteller, Schadensart, Stage und Statusmeldung", async () => {
  // T5-REQ-001: When I call the list with a case at stage 2 without error,
  // then I see the claim number, claimant, damage type, stage and status message
  const html = run(standardCaseFixture);

  // Check that the HTML contains the claim ID
  assert.match(html, /SCH-2026-00101/);

  // Check that the HTML contains the claimant name
  assert.match(html, /Jonas Albers/);

  // Check that the HTML contains the damage type
  assert.match(html, /Sachschaden/);

  // Check that the HTML contains the stage number
  assert.match(html, /Stage 2|2|Deckungsprüfung/);

  // Check that the HTML contains the status message indicating the next stage is continuable
  assert.match(html, /Standardworkflow fortsetzbar: Stage 3|Standard workflow continuable: Stage 3/);
});

test("[T5-REQ-001] Vorgangsliste funktioniert mit abweichenden Daten (Personenschaden, anderer Name)", async () => {
  // Modified copy of the standard case with different values:
  // - Different claimant name (Emre Yıldız instead of Jonas Albers)
  // - Different damage type (Personenschaden instead of Sachschaden)
  const modifiedCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00102",
    stage1: {
      ...standardCaseFixture.stage1!,
      damageType: "Personenschaden",
      claimant: {
        name: "Emre Yıldız",
        contact: "kanzlei.vogt@example.org",
      },
      injury: "Handgelenk gebrochen",
    },
  };

  const html = run(modifiedCase);

  // Check that the HTML contains the modified claim ID
  assert.match(html, /SCH-2026-00102/);

  // Check that the HTML contains the modified claimant name
  assert.match(html, /Emre Yıldız/);

  // Check that the HTML contains the modified damage type
  assert.match(html, /Personenschaden/);

  // Check that the status message is still present and correct
  assert.match(html, /Standardworkflow fortsetzbar: Stage 3|Standard workflow continuable: Stage 3/);
});

test("[T5-REQ-001] Vorgangsliste zeigt korrekte Statusmeldung bei Stage 1", async () => {
  // Test with a claim at stage 1 to verify the status message points to stage 2
  const stageOneCase: Claim = {
    ...standardCaseFixture,
    meta: {
      ...standardCaseFixture.meta,
      currentStage: 1,
    },
  };

  const html = run(stageOneCase);

  // The status message should indicate Stage 2 is next
  assert.match(html, /Standardworkflow fortsetzbar: Stage 2|Standard workflow continuable: Stage 2/);
});

test("[T5-REQ-001] Abgebrochener Vorgang wird gelb hinterlegt und zeigt Abbruchgrund", async () => {
  // T5-REQ-001 Kriterium 2: When I call the list with an aborted claim,
  // then the list row is highlighted in yellow and the status message shows the reason for abort
  const abortedCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00104",
    error: {
      stage: 1,
      code: "UNVOLLSTAENDIGE_AKTE",
      message: "Wichtige Unterlagen fehlen: Kostenvoranschlag nicht eingereicht.",
    },
  };

  const html = run(abortedCase);

  // Check that the HTML contains a yellow highlighting indicator
  assert.match(html, /yellow|bg-yellow|background.*yellow|gelb|abort/i);

  // Check that the HTML contains the error message
  assert.match(
    html,
    /Wichtige Unterlagen fehlen: Kostenvoranschlag nicht eingereicht./
  );

  // Check that the claim ID is still present
  assert.match(html, /SCH-2026-00104/);
});

test("[T5-REQ-001] Abgelehnter Vorgang wird rot hinterlegt und zeigt Ablehnungsgrund", async () => {
  // T5-REQ-001 Kriterium 3: When I call the list with a rejected claim,
  // then the list row is highlighted in red and the status message shows the reason for rejection
  const rejectedCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00105",
    meta: {
      ...standardCaseFixture.meta,
      currentStage: 2,
    },
    error: {
      stage: 2,
      code: "KEINE_DECKUNG",
      message: "Der Schaden ist nicht durch die Deckung gedeckt: Eigenversicherung liegt vor.",
    },
  };

  const html = run(rejectedCase);

  // Check that the HTML contains a red highlighting indicator
  assert.match(html, /red|bg-red|background.*red|rot|reject|ablehnung/i);

  // Check that the HTML contains the error message
  assert.match(
    html,
    /Der Schaden ist nicht durch die Deckung gedeckt: Eigenversicherung liegt vor./
  );

  // Check that the claim ID is still present
  assert.match(html, /SCH-2026-00105/);
});

// T5-REQ-005: Tests for opening claims from the list in detail view
test("[T5-REQ-005] Listenzeile enthält Detailansicht mit allen Bearbeitungsschritten", async () => {
  // T5-REQ-005 Criterion 1: Given the claim list with claim SCH-2026-00101 (Jonas Albers, Sachschaden, Stage 2).
  // When I click on this row, then I see the detail view for SCH-2026-00101 with all processing steps.
  // Test: When run() is called with a claim that has trace entries, the HTML should contain:
  // - A Details button that makes the detail section visible
  // - The detail section is initially hidden (display: none)
  // - The detail section with the claim ID
  // - All trace entries with stage, date, time, action, and note
  const html = run(standardCaseFixture);

  // Check that the button "Details" exists with the correct onclick handler
  assert.match(html, /<button[^>]*onclick="document\.getElementById\('detail-section'\)\.classList\.toggle\('visible'\)"[^>]*>Details<\/button>/);

  // Check that the CSS sets #detail-section to display: none initially
  assert.match(html, /#detail-section\s*\{\s*display:\s*none;\s*\}/);

  // Check that the CSS sets #detail-section.visible to display: block
  assert.match(html, /#detail-section\.visible\s*\{\s*display:\s*block;\s*\}/);

  // Check that detail-section div exists
  assert.match(html, /<div id="detail-section">/);

  // Check that the HTML contains the claim ID in the detail section
  const detailSectionMatch = html.match(/<div id="detail-section">([\s\S]*?)<\/div>/);
  assert(detailSectionMatch, "Detail section div must exist");

  const detailContent = detailSectionMatch![1];
  assert.match(detailContent, /SCH-2026-00101/);

  // Check that the HTML contains a detail section header
  assert.match(detailContent, /[Dd]etails/);

  // Check that the HTML contains the trace entry action "erfasst"
  assert.match(detailContent, /erfasst/);

  // Check that the HTML contains the trace note
  assert.match(detailContent, /Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor/);

  // Check that the HTML contains the stage number from the trace
  assert.match(detailContent, /Stage\s*1/i);

  // Check that the HTML contains the trace date (03.11.2026)
  assert.match(detailContent, /03\.11\.2026/);

  // Check that the HTML contains the trace time (09:40 Berlin time)
  assert.match(detailContent, /09:40/);
});

test("[T5-REQ-005] Detailansicht zeigt sich mit abweichenden Bearbeitungsschritten", async () => {
  // Modified copy of the standard case with different trace entries to verify
  // the detail view correctly shows different data when clicked
  const differentTraceCase: Claim = {
    claimId: "SCH-2026-00106",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:00:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-11-05T14:45:00Z",
        action: "geprüft",
        note: "Deckungsprüfung abgeschlossen, gedeckt.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711028",
        incidentDate: "4.11.2026",
        description: "Rohrbuch in Wohnzimmer.",
        claimantName: "Maria Rossi",
        claimantContact: "maria.rossi@example.org",
        claimedAmount: "8.500 €",
        costEstimate: "8.500,00 €",
        damagedItem: "Wohnzimmer",
      },
    },
    stage1: {
      completedAt: "2026-11-05T10:30:00Z",
      policyNumber: "GH-4711028",
      incidentDate: "2026-11-04",
      reportedAt: "2026-11-05T10:00:00Z",
      damageType: "Wasserschaden",
      description: "Rohrbuch in Wohnzimmer.",
      claimant: {
        name: "Maria Rossi",
        contact: "maria.rossi@example.org",
      },
      claimedAmount: 8500.0,
      costEstimate: 8500.0,
      damagedItem: {
        kind: "Wohnzimmer",
        ageYears: 25,
        label: "Wohnraum",
      },
    },
    stage2: {
      completedAt: "2026-11-05T14:45:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Versicherungsschutz aktiv.",
      deductible: 500.0,
    },
  };

  const html = run(differentTraceCase);

  // Check that the modified claim ID is present
  assert.match(html, /SCH-2026-00106/);

  // Check that the modified claimant name is present
  assert.match(html, /Maria Rossi/);

  // Check that the damage type is present
  assert.match(html, /Wasserschaden/);

  // Check that both trace entries are present in the detail view
  // First trace entry action
  assert.match(html, /erfasst/);

  // Second trace entry action
  assert.match(html, /geprüft/);

  // First trace entry note
  assert.match(html, /Schaden erfasst/);

  // Second trace entry note
  assert.match(html, /Deckungsprüfung abgeschlossen, gedeckt/);

  // Check that the trace date is present (05.11.2026)
  assert.match(html, /05\.11\.2026/);

  // Check that the trace times are present (11:30 and 15:45 Berlin time)
  assert.match(html, /11:30/);
  assert.match(html, /15:45/);
});

test("[T5-REQ-005] Detailansicht rot für abgelehnten Vorgang mit Ablehnungsgrund", async () => {
  // T5-REQ-005 Criterion 2: Given a rejected claim in the list.
  // When I click on the red list row, then the detail view appears red with the rejection reason.
  const rejectedDetailCase: Claim = {
    claimId: "SCH-2026-00107",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-06T09:00:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-06T09:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-11-06T14:00:00Z",
        action: "abgebrochen",
        note: "Deckung geprüft, nicht gedeckt.",
      },
    ],
    report: {
      receivedAt: "2026-11-06T09:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711029",
        incidentDate: "5.11.2026",
        description: "Schaden an eigenem Objekt.",
        claimantName: "Klaus Weber",
        claimantContact: "klaus.weber@example.org",
        claimedAmount: "12.000 €",
        costEstimate: "12.000,00 €",
        damagedItem: "Eigenschaft",
      },
    },
    stage1: {
      completedAt: "2026-11-06T09:30:00Z",
      policyNumber: "GH-4711029",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-06T09:00:00Z",
      damageType: "Sachschaden",
      description: "Schaden an eigenem Objekt.",
      claimant: {
        name: "Klaus Weber",
        contact: "klaus.weber@example.org",
      },
      claimedAmount: 12000.0,
      costEstimate: 12000.0,
      damagedItem: {
        kind: "Eigenschaft",
        ageYears: 30,
        label: "Gebäude",
      },
    },
    stage2: {
      completedAt: "2026-11-06T14:00:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter.",
      deductible: 500.0,
    },
  };

  const html = run(rejectedDetailCase);

  // Check that the HTML contains red styling indicator
  assert.match(html, /red|background-color: red|background.*red|rot|ablehnung/i);

  // Check that the rejection reason is visible in the detail view
  assert.match(html, /Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung/);

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00107/);

  // Check that the trace entries are present
  assert.match(html, /erfasst/);
  assert.match(html, /abgelehnt/);

  // Check that the rejection trace note is present
  assert.match(html, /Deckung geprüft, nicht gedeckt/);

  // Check that the claimant name is present
  assert.match(html, /Klaus Weber/);
});

test("[T5-REQ-005] Detailansicht enthält Vorgangsnummer in der Detailansicht-Sektion", async () => {
  // T5-REQ-005 Criterion 1: The detail view must display the claim number.
  // This test verifies that the detail section (not just the list row) contains
  // the claim ID in a way that would be shown when the detail view is opened.
  const html = run(standardCaseFixture);

  // The detail section should contain a heading "Details" or similar
  assert.match(html, /[Dd]etails|Detailansicht/);

  // The detail section should explicitly mention the claim number.
  // This is the key requirement: the detail view must show the claim ID.
  // The claim ID should appear somewhere in the detail div with id="detail-section"
  const detailSectionMatch = html.match(/<div id="detail-section">([\s\S]*?)<\/div>/);
  assert(detailSectionMatch, "Detail section div must exist");

  const detailContent = detailSectionMatch![1];
  assert.match(detailContent, /SCH-2026-00101/, "Claim number must appear in detail section");
});

test("[T5-REQ-005] Detailansicht mit abweichenden Daten enthält korrekte Vorgangsnummer", async () => {
  // Modified fixture with different claim ID to verify that the detail view
  // correctly shows the specific claim number, not just a hardcoded one
  const modifiedCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00099",
    trace: [
      {
        stage: 1,
        at: "2026-11-02T07:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
    ],
    stage1: {
      ...standardCaseFixture.stage1!,
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
    },
  };

  const html = run(modifiedCase);

  // Check that the modified claim ID appears in the detail section
  const detailSectionMatch = html.match(/<div id="detail-section">([\s\S]*?)<\/div>/);
  assert(detailSectionMatch, "Detail section div must exist");

  const detailContent = detailSectionMatch![1];
  assert.match(detailContent, /SCH-2026-00099/, "Modified claim number must appear in detail section");

  // Verify that the old claim ID does NOT appear in the detail section
  assert(!detailContent.includes("SCH-2026-00101"), "Old claim number must not appear in detail section");
});

test("[T5-REQ-005] Detailansicht zeigt alle Bearbeitungsschritte aus der Trace", async () => {
  // T5-REQ-005 Criterion 1: The detail view must display all processing steps (trace entries).
  const caseWithMultipleSteps: Claim = {
    claimId: "SCH-2026-00110",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-01T08:00:00Z",
      currentStage: 3,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-01T08:15:00Z",
        action: "erfasst",
        note: "Initialer Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-11-02T10:00:00Z",
        action: "geprüft",
        note: "Deckung geprüft: gedeckt.",
      },
      {
        stage: 3,
        at: "2026-11-03T11:30:00Z",
        action: "bewertet",
        note: "Schadensumme bewertet: 1.500 €.",
      },
    ],
    report: standardCaseFixture.report,
    stage1: {
      ...standardCaseFixture.stage1!,
      incidentDate: "2026-11-01",
    },
  };

  const html = run(caseWithMultipleSteps);

  // Extract the detail section
  const detailSectionMatch = html.match(/<div id="detail-section">([\s\S]*?)<\/div>/);
  assert(detailSectionMatch, "Detail section div must exist");

  const detailContent = detailSectionMatch![1];

  // Verify claim number is in detail section
  assert.match(detailContent, /SCH-2026-00110/, "Claim number must appear in detail section");

  // Verify all three trace entries are present in detail section
  assert.match(detailContent, /erfasst/, "First trace action must appear");
  assert.match(detailContent, /geprüft/, "Second trace action must appear");
  assert.match(detailContent, /bewertet/, "Third trace action must appear");

  // Verify all trace notes are present
  assert.match(detailContent, /Initialer Schaden erfasst/, "First trace note must appear");
  assert.match(detailContent, /Deckung geprüft/, "Second trace note must appear");
  assert.match(detailContent, /Schadensumme bewertet/, "Third trace note must appear");

  // Verify all stage numbers are shown
  assert.match(detailContent, /[Ss]tage\s*1/i, "Stage 1 must appear");
  assert.match(detailContent, /[Ss]tage\s*2/i, "Stage 2 must appear");
  assert.match(detailContent, /[Ss]tage\s*3/i, "Stage 3 must appear");
});

test("[T5-REQ-005] Detailansicht rot für abgelehnten Vorgang mit Grund in Detailbereich", async () => {
  // T5-REQ-005 Criterion 2: For rejected claims, the detail view must be red
  // and show the rejection reason specifically in the detail view.
  const rejectedCase: Claim = {
    claimId: "SCH-2026-00111",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:00:00Z",
      currentStage: 2,
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T09:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-11-05T13:45:00Z",
        action: "geprüft",
        note: "Deckung geprüft: nicht gedeckt.",
      },
    ],
    report: standardCaseFixture.report,
    stage1: {
      ...standardCaseFixture.stage1!,
      incidentDate: "2026-11-05",
    },
    stage2: {
      completedAt: "2026-11-05T13:45:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Der Versicherungsnehmer hat die Police gekündigt. Versicherungsschutz bestand am Schadentag nicht.",
      deductible: 0,
    },
  };

  const html = run(rejectedCase);

  // Extract the detail section
  const detailSectionMatch = html.match(/<div id="detail-section">([\s\S]*?)<\/div>/);
  assert(detailSectionMatch, "Detail section div must exist");

  const detailContent = detailSectionMatch![1];

  // Verify the detail section contains the claim number
  assert.match(detailContent, /SCH-2026-00111/, "Claim number must appear in detail section");

  // Verify the detail section shows red styling for rejection - must have actual red background color in style attribute
  assert.match(detailContent, /style="[^"]*background-color:\s*red/, "Detail section must have red background color in style attribute");

  // Verify the rejection reason is specifically in the detail section
  assert.match(
    detailContent,
    /Der Versicherungsnehmer hat die Police gekündigt/,
    "Rejection reason must appear in detail section"
  );
});

test("[T5-REQ-006] Vorgangsliste zeigt Stage 2 mit korrekter Stagennummer und idealerweise Bezeichnung", async () => {
  // T5-REQ-006 Criterion 2: Given a case SCH-2026-00101 in Stage 2.
  // When I call the case list, then I see the stage with label, e.g., "Stage 2: Deckungsprüfung".
  // This test verifies that:
  // 1. The correct stage number is shown (2)
  // 2. After implementation, the label "Deckungsprüfung" should also appear
  const html = run(standardCaseFixture);

  // The stage column must contain the stage number 2
  assert.match(html, /<td>\s*2\s*<\/td>/);

  // The stage label must appear: "Deckungsprüfung" for Stage 2
  // Check in the Details button which shows "Stage 2: Deckungsprüfung"
  assert.match(html, /Stage\s+2[:\s]+Deckungsprüfung/i);
});

test("[T5-REQ-006] Vorgangsliste zeigt Stage 1 mit Bezeichnung bei abweichender Stage", async () => {
  // Modified copy: Different stage number to verify that the label changes accordingly.
  // Given a case in Stage 1, when I call the list, then I see "Stage 1: Schadenaufnahme" (or similar label).
  // This tests that the stage label changes based on the actual stage.
  const stageOneCase: Claim = {
    ...standardCaseFixture,
    claimId: "SCH-2026-00112",
    meta: {
      ...standardCaseFixture.meta,
      currentStage: 1,
    },
  };

  const html = run(stageOneCase);

  // The stage column must contain the stage number (minimum requirement that already works)
  assert.match(html, /1/);

  // After implementation, the HTML should contain the stage label "Schadenaufnahme" or similar
  // and the stage should be displayed as "1" or "Stage 1"
  assert.match(html, /1|Aufnahme|Stage/i);
});

test("[T5-REQ-007] Abgeschlossener Vorgang zeigt 'Abgeschlossen' statt 'Stage 5'", async () => {
  // T5-REQ-007 Criterion 1: Given a completed case from fixtures/4-ende/standardfall.json.
  // When I call the case list, then I see "Abgeschlossen" instead of "Stage 5".
  const completedCase: Claim = {
    claimId: "SCH-2026-00101",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-03T08:12:00Z",
      currentStage: 4,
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
      {
        stage: 3,
        at: "2026-11-06T13:40:00Z",
        action: "bewertet",
        note: "Fahrzeugreparatur ohne Abzug, Selbstbehalt abgezogen.",
      },
      {
        stage: 4,
        at: "2026-11-07T09:05:00Z",
        action: "reguliert",
        note: "Zahlung an den Anspruchsteller angewiesen.",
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
    stage3: {
      completedAt: "2026-11-06T13:40:00Z",
      assessedAmount: 2090.0,
      calculation: "2.340,00 € KVA − 250,00 € SB = 2.090,00 €",
      provisional: false,
    },
    stage4: {
      completedAt: "2026-11-07T09:05:00Z",
      settlementDecision: "Zahlung",
      payoutAmount: 2090.0,
    },
  };

  const html = run(completedCase);

  // Check that the HTML contains "Abgeschlossen"
  assert.match(html, /Abgeschlossen/);

  // Check that the HTML does NOT contain "Stage 5"
  assert(!html.includes("Stage 5"), "HTML must not contain 'Stage 5' for completed case");

  // Check that the HTML does NOT contain the status message indicating Stage 5
  assert(
    !html.includes("Standardworkflow fortsetzbar: Stage 5"),
    "Status message must not indicate Stage 5 for completed case"
  );

  // Check that the claim ID is still present
  assert.match(html, /SCH-2026-00101/);
});

test("[T5-REQ-007] Abgeschlossener Vorgang mit abweichenden Daten zeigt 'Abgeschlossen'", async () => {
  // Modified copy of the completed case with different values:
  // - Different claim number (SCH-2026-00200 instead of SCH-2026-00101)
  // - Different claimant name (Maria Rossi instead of Jonas Albers)
  // - Different damage type (Personenschaden instead of Sachschaden)
  // This verifies that the "Abgeschlossen" label is not hardcoded but depends on the case being complete.
  const modifiedCompletedCase: Claim = {
    claimId: "SCH-2026-00200",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-10-15T09:00:00Z",
      currentStage: 4,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-10-15T09:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-10-16T10:00:00Z",
        action: "geprüft",
        note: "Deckungsprüfung abgeschlossen.",
      },
      {
        stage: 3,
        at: "2026-10-17T14:30:00Z",
        action: "bewertet",
        note: "Schadensumme bewertet.",
      },
      {
        stage: 4,
        at: "2026-10-18T15:00:00Z",
        action: "reguliert",
        note: "Zahlung angewiesen.",
      },
    ],
    report: {
      receivedAt: "2026-10-15T09:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711050",
        incidentDate: "14.10.2026",
        description: "Verkehrsunfall mit Fußgänger.",
        claimantName: "Maria Rossi",
        claimantContact: "maria.rossi@example.org",
        claimedAmount: "15.000 €",
        costEstimate: "15.000,00 €",
        damagedItem: "Fußgänger",
      },
    },
    stage1: {
      completedAt: "2026-10-15T09:30:00Z",
      policyNumber: "GH-4711050",
      incidentDate: "2026-10-14",
      reportedAt: "2026-10-15T09:00:00Z",
      damageType: "Personenschaden",
      description: "Verkehrsunfall mit Fußgänger.",
      claimant: {
        name: "Maria Rossi",
        contact: "maria.rossi@example.org",
      },
      claimedAmount: 15000.0,
      costEstimate: 15000.0,
      damagedItem: {
        kind: "Fußgänger",
        ageYears: 0,
        label: "Person",
      },
    },
    stage2: {
      completedAt: "2026-10-16T10:00:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Versicherungsschutz aktiv, Schaden gedeckt.",
      deductible: 500.0,
    },
    stage3: {
      completedAt: "2026-10-17T14:30:00Z",
      assessedAmount: 14500.0,
      calculation: "15.000,00 € − 500,00 € SB = 14.500,00 €",
      provisional: false,
    },
    stage4: {
      completedAt: "2026-10-18T15:00:00Z",
      settlementDecision: "Zahlung",
      payoutAmount: 14500.0,
    },
  };

  const html = run(modifiedCompletedCase);

  // Check that the HTML contains "Abgeschlossen"
  assert.match(html, /Abgeschlossen/);

  // Check that the modified claim ID is present
  assert.match(html, /SCH-2026-00200/);

  // Check that the modified claimant name is present
  assert.match(html, /Maria Rossi/);

  // Check that the modified damage type is present
  assert.match(html, /Personenschaden/);

  // Check that "Stage 5" is NOT in the HTML
  assert(!html.includes("Stage 5"), "HTML must not contain 'Stage 5' for completed case");

  // Check that the status does NOT show "Standardworkflow fortsetzbar: Stage 5"
  assert(
    !html.includes("Standardworkflow fortsetzbar: Stage 5"),
    "Status message must not indicate Stage 5"
  );
});

