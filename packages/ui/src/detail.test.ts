import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Base fixture for detail view tests
const baseDetailFixture: Claim = {
  claimId: "SCH-2026-00102",
  meta: {
    contractVersion: "1.1.0",
    createdAt: "2025-12-19T08:12:00Z",
    currentStage: 1,
    testCase: "Standardfall",
  },
  trace: [
    {
      stage: 1,
      at: "2025-12-19T08:40:00Z",
      action: "erfasst",
      note: "Meldung vollständig.",
    },
  ],
  report: {
    receivedAt: "2026-11-04T10:30:00Z",
    channel: "Formular",
    answers: {
      policyNumber: "gh 4711024",
      incidentDate: "19.12.2025",
      description: "Schaden am Gebäude.",
      claimantName: "Test Claimant",
      claimantContact: "test@example.org",
      claimedAmount: "5.000 €",
      costEstimate: "5.000,00 €",
      damagedItem: "Gebäude",
    },
  },
  stage1: {
    completedAt: "2025-12-19T08:40:00Z",
    policyNumber: "GH-4711024",
    incidentDate: "2025-12-19",
    reportedAt: "2026-11-04T10:30:00Z",
    damageType: "Sachschaden",
    description: "Schaden am Gebäude.",
    claimant: {
      name: "Test Claimant",
      contact: "test@example.org",
    },
    claimedAmount: 5000.0,
    costEstimate: 5000.0,
    damagedItem: {
      kind: "Gebäude",
      ageYears: 20,
      label: "Wohnhaus",
    },
  },
};

test("[T5-REQ-002] Detailansicht zeigt Schadendatum und Meldedatum in deutschem Format", async () => {
  // T5-REQ-002: Given a case SCH-2026-00102 with damage date 19.12.2025 and report date 04.11.2026,
  // when I open the detail view, then I see both dates in German format (19.12.2025 and 04.11.2026)
  const html = run(baseDetailFixture);

  // Check that the HTML contains the damage date in German format (19.12.2025)
  assert.match(html, /19\.12\.2025/);

  // Check that the HTML contains the report date in German format (04.11.2026)
  assert.match(html, /04\.11\.2026/);
});

test("[T5-REQ-002] Detailansicht funktioniert mit abweichenden Daten (anderes Datum)", async () => {
  // Modified copy of the base detail fixture with different dates:
  // - Different damage date (01.01.2026)
  // - Different report date (15.01.2026)
  const modifiedCase: Claim = {
    ...baseDetailFixture,
    claimId: "SCH-2026-00103",
    meta: {
      ...baseDetailFixture.meta,
      createdAt: "2026-01-01T08:00:00Z",
    },
    report: {
      ...baseDetailFixture.report!,
      receivedAt: "2026-01-15T14:00:00Z",
      answers: {
        ...baseDetailFixture.report!.answers,
        incidentDate: "1.1.2026",
      },
    },
    stage1: {
      ...baseDetailFixture.stage1!,
      incidentDate: "2026-01-01",
      reportedAt: "2026-01-15T14:00:00Z",
    },
  };

  const html = run(modifiedCase);

  // Check that the HTML contains the modified damage date (01.01.2026)
  assert.match(html, /01\.01\.2026/);

  // Check that the HTML contains the modified report date (15.01.2026)
  assert.match(html, /15\.01\.2026/);

  // Check that the claim ID is correct
  assert.match(html, /SCH-2026-00103/);
});

test("[T5-REQ-003] Abgelehnter Vorgang zeigt rote Kennzeichnung in Detailansicht", async () => {
  // T5-REQ-003: Given a rejected claim SCH-2026-00103 with reason "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung."
  // When I open the detail view, then the claim header is highlighted in red and the reason is visible next to or under the status line
  const rejectedCase: Claim = {
    ...baseDetailFixture,
    claimId: "SCH-2026-00103",
    meta: {
      ...baseDetailFixture.meta,
      currentStage: 2,
    },
    stage2: {
      completedAt: "2026-11-05T14:45:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
      deductible: 250.0,
    },
  };

  const html = run(rejectedCase);

  // Check that the HTML contains red styling indicator
  assert.match(html, /red|background-color: red|background.*red|rot/i);

  // Check that the HTML contains the rejection reason
  assert.match(
    html,
    /Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung/
  );

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00103/);
});

test("[T5-REQ-003] Abgelehnter Vorgang funktioniert mit abweichender Begründung", async () => {
  // Modified copy of rejected case with different rejection reason:
  // - Different claim ID (SCH-2026-00104)
  // - Different damage type (Personenschaden)
  // - Different rejection reason
  const differentRejectCase: Claim = {
    ...baseDetailFixture,
    claimId: "SCH-2026-00104",
    meta: {
      ...baseDetailFixture.meta,
      currentStage: 2,
    },
    stage1: {
      ...baseDetailFixture.stage1!,
      damageType: "Personenschaden",
      description: "Besucher hat auf der Treppe des Mietshauses einen Sturz gehabt.",
      injury: "Beinserienbuch mit Bruch",
      claimant: {
        name: "Dr. Petra Müller",
        contact: "petra.mueller@example.org",
      },
    },
    stage2: {
      completedAt: "2026-11-06T10:30:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Die Haftung für Treppenstürze ist ausgeschlossen. Der Versicherte hat nicht dafür gesorgt, dass die Treppe in verkehrssicherer Weise begehbar war.",
      deductible: 250.0,
    },
  };

  const html = run(differentRejectCase);

  // Check that the HTML contains red styling indicator
  assert.match(html, /red|background-color: red|background.*red|rot/i);

  // Check that the HTML contains the different rejection reason
  assert.match(html, /Die Haftung für Treppenstürze ist ausgeschlossen/);

  // Check that the modified claim ID is present
  assert.match(html, /SCH-2026-00104/);

  // Check that the modified damage type is present
  assert.match(html, /Personenschaden/);
});

test("[T5-REQ-004] Detailansicht zeigt Bearbeitungshistorie mit allen Feldern", async () => {
  // T5-REQ-004: Given a case SCH-2026-00101 with one processing step:
  // Stage 1 on 03.11.2026 at 08:40, action "erfasst", note "Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor."
  // When I open the detail view, then I see this entry with stage number, date, time, action and note
  const historyCase: Claim = {
    claimId: "SCH-2026-00101",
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
        note: "Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor.",
      },
    ],
    report: {
      receivedAt: "2026-11-03T08:12:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711023",
        incidentDate: "1.11.2026",
        description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
        claimantName: "Jonas Albers",
        claimantContact: "jonas.albers@example.org",
        claimedAmount: "2.340 €",
        costEstimate: "2.340,00 €",
        damagedItem: "Auto, Baujahr 2021",
      },
    },
    stage1: {
      completedAt: "2026-11-03T08:40:00Z",
      policyNumber: "GH-4711023",
      incidentDate: "2026-11-01",
      reportedAt: "2026-11-03T08:12:00Z",
      damageType: "Sachschaden",
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen.",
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

  const html = run(historyCase);

  // Check that the trace date is in the HTML (03.11.2026)
  assert.match(html, /03\.11\.2026/);

  // Check that the trace time is in the HTML (09:40 Berlin time, UTC+1 in November)
  assert.match(html, /09:40/);

  // Check that the action "erfasst" is in the HTML
  assert.match(html, /erfasst/);

  // Check that the trace note is in the HTML
  assert.match(html, /Meldung vollständig, Kostenvoranschlag der Werkstatt liegt vor/);

  // Check that the stage number is in the HTML
  assert.match(html, /[Ss]tage\s*1|1[\s\:]|Stufe\s*1/i);
});

test("[T5-REQ-004] Bearbeitungshistorie funktioniert mit abweichenden Daten", async () => {
  // Modified copy of history case with different:
  // - Claim ID (SCH-2026-00105)
  // - Stage 2 instead of stage 1
  // - Different timestamp (02.12.2026 at 14:30)
  // - Different action (geprüft instead of erfasst)
  // - Different note
  const differentHistoryCase: Claim = {
    claimId: "SCH-2026-00105",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-12-02T14:00:00Z",
      currentStage: 2,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-12-02T10:00:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-12-02T14:30:00Z",
        action: "geprüft",
        note: "Deckung geprüft, Versicherungsschutz aktiv.",
      },
    ],
    report: {
      receivedAt: "2026-12-02T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711025",
        incidentDate: "1.12.2026",
        description: "Rohrbuch in Wohnzimmer.",
        claimantName: "Max Hoffmann",
        claimantContact: "max@example.org",
        claimedAmount: "15.000 €",
        costEstimate: "15.000,00 €",
        damagedItem: "Wohnzimmer",
      },
    },
    stage1: {
      completedAt: "2026-12-02T10:00:00Z",
      policyNumber: "GH-4711025",
      incidentDate: "2026-12-01",
      reportedAt: "2026-12-02T10:00:00Z",
      damageType: "Wasserschaden",
      description: "Rohrbuch in Wohnzimmer.",
      claimant: {
        name: "Max Hoffmann",
        contact: "max@example.org",
      },
      claimedAmount: 15000.0,
      costEstimate: 15000.0,
      damagedItem: {
        kind: "Wohnzimmer",
        ageYears: 10,
        label: "Wohnraum",
      },
    },
    stage2: {
      completedAt: "2026-12-02T14:30:00Z",
      coverageDecision: "gedeckt",
      reasoning: "Versicherungsschutz aktiv.",
      deductible: 500.0,
    },
  };

  const html = run(differentHistoryCase);

  // Check that the trace date for stage 2 is in the HTML (02.12.2026)
  assert.match(html, /02\.12\.2026/);

  // Check that the trace time for stage 2 is in the HTML (15:30 Berlin time, UTC+1 in December)
  assert.match(html, /15:30/);

  // Check that the action "geprüft" is in the HTML
  assert.match(html, /geprüft/);

  // Check that the modified note is in the HTML
  assert.match(html, /Deckung geprüft, Versicherungsschutz aktiv/);

  // Check that the modified claim ID is present
  assert.match(html, /SCH-2026-00105/);
});

test("[T5-REQ-004] Bearbeitungshistorie zeigt sich auch ohne Schadendatum oder Meldedatum", async () => {
  // T5-REQ-004 Criterion 2: Given a case without incident date or report date, but with processing steps.
  // When I open the detail view, then I see the processing history anyway.
  const noDatesCase: Claim = {
    claimId: "SCH-2026-00106",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T10:00:00Z",
      currentStage: 1,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst, aber Daten noch prüfen.",
      },
    ],
    report: {
      receivedAt: "2026-11-05T10:00:00Z",
      channel: "Telefon",
      answers: {
        policyNumber: "gh 4711026",
        incidentDate: "",
        description: "Schaden am Dach.",
        claimantName: "Test Person",
        claimantContact: "test@example.org",
        claimedAmount: "3.000 €",
        costEstimate: "3.000,00 €",
        damagedItem: "Dach",
      },
    },
    stage1: {
      completedAt: "2026-11-05T10:30:00Z",
      policyNumber: "GH-4711026",
      incidentDate: undefined,
      reportedAt: undefined,
      damageType: "Sachschaden",
      description: "Schaden am Dach.",
      claimant: {
        name: "Test Person",
        contact: "test@example.org",
      },
      claimedAmount: 3000.0,
      costEstimate: 3000.0,
      damagedItem: {
        kind: "Dach",
        ageYears: 15,
        label: "Dachfläche",
      },
    },
  };

  const html = run(noDatesCase);

  // Check that the trace date is in the HTML (05.11.2026)
  assert.match(html, /05\.11\.2026/);

  // Check that the trace time is in the HTML (11:30 Berlin time, UTC+1)
  assert.match(html, /11:30/);

  // Check that the action is in the HTML
  assert.match(html, /erfasst/);

  // Check that the trace note is in the HTML
  assert.match(html, /Schaden erfasst, aber Daten noch prüfen/);

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00106/);

  // Check that "Bearbeitungshistorie" header appears even without dates
  assert.match(html, /Bearbeitungshistorie/);
});

test("[T5-REQ-004] Bearbeitungshistorie zeigt sich auch ohne Notiz", async () => {
  // T5-REQ-004 Criterion 3: Given a processing step without note.
  // When I open the detail view, then I see the entry but no "undefined".
  const noNoteCase: Claim = {
    claimId: "SCH-2026-00107",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-06T09:00:00Z",
      currentStage: 1,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-06T09:15:00Z",
        action: "erfasst",
        note: undefined,
      },
    ],
    report: {
      receivedAt: "2026-11-06T09:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711027",
        incidentDate: "5.11.2026",
        description: "Rohrbuch in Küche.",
        claimantName: "Anna Schmidt",
        claimantContact: "anna.schmidt@example.org",
        claimedAmount: "1.500 €",
        costEstimate: "1.500,00 €",
        damagedItem: "Küche",
      },
    },
    stage1: {
      completedAt: "2026-11-06T09:15:00Z",
      policyNumber: "GH-4711027",
      incidentDate: "2026-11-05",
      reportedAt: "2026-11-06T09:00:00Z",
      damageType: "Wasserschaden",
      description: "Rohrbuch in Küche.",
      claimant: {
        name: "Anna Schmidt",
        contact: "anna.schmidt@example.org",
      },
      claimedAmount: 1500.0,
      costEstimate: 1500.0,
      damagedItem: {
        kind: "Küche",
        ageYears: 8,
        label: "Küchenraum",
      },
    },
  };

  const html = run(noNoteCase);

  // Check that the trace date is in the HTML (06.11.2026)
  assert.match(html, /06\.11\.2026/);

  // Check that the trace time is in the HTML (10:15 Berlin time, UTC+1)
  assert.match(html, /10:15/);

  // Check that the action is in the HTML
  assert.match(html, /erfasst/);

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00107/);

  // Check that "undefined" does NOT appear in the HTML
  assert.doesNotMatch(html, /undefined/i);

  // Check that the trace entry exists (can be identified by the stage and date)
  assert.match(html, /Stage 1/i);
});

test("[T5-REQ-006] Abgelehnte Vorgänge zeigen rote Ablehnungsanzeige auch ohne Daten", async () => {
  // T5-REQ-006 Criterion 1: Given a rejected case SCH-2026-00103 with reason "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung."
  // When I open the detail view, then I see the red rejection notice with this reason.
  // Specifically, the red notice should appear even if there are no dates (bug fix for T5-REQ-003).
  const rejectedWithoutDates: Claim = {
    claimId: "SCH-2026-00103",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-05T09:47:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-05T10:02:00Z",
        action: "erfasst",
        note: "Möglicher Eigenschaden.",
      },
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
        description: "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen.",
        claimantName: "Hausverwaltung Kramer & Söhne GbR",
        claimantContact: "info@kramer-soehne.example.org",
        claimedAmount: "8.900 €",
        costEstimate: "8.900 €",
        damagedItem: "Parkett und Einbauküche",
      },
    },
    stage1: {
      completedAt: "2026-11-05T10:02:00Z",
      policyNumber: "GH-4712390",
      incidentDate: undefined,
      reportedAt: undefined,
      damageType: "Sachschaden",
      description: "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen.",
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
      reasoning: "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung. Die Gebäudehaftpflicht deckt nur Schäden Dritter; zuständig ist die Wohngebäudeversicherung.",
      deductible: 250.0,
    },
  };

  const html = run(rejectedWithoutDates);

  // Check that red styling is present for the rejection notice
  assert.match(html, /background-color:\s*red|background.*red/i);

  // Check that the exact rejection reason is visible in the HTML
  assert.match(html, /Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung/);

  // Check that "Ablehnung" label is present
  assert.match(html, /Ablehnung/i);

  // Check that the claim ID is correct
  assert.match(html, /SCH-2026-00103/);
});

test("[T5-REQ-006] Bearbeitungsschritte zeigen kein 'undefined' statt leerer Notiz", async () => {
  // T5-REQ-006 Criterion 3: Given a processing step without note.
  // When I open the detail view, then I see no text "undefined" but a space or "–".
  // This is a stress test with an empty string note.
  const emptyNoteCase: Claim = {
    claimId: "SCH-2026-00108",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-07T10:00:00Z",
      currentStage: 1,
      testCase: "Standardfall",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-07T10:30:00Z",
        action: "erfasst",
        note: "",
      },
    ],
    report: {
      receivedAt: "2026-11-07T10:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711028",
        incidentDate: "6.11.2026",
        description: "Rohrbuch in Wohnung.",
        claimantName: "Robert Wagner",
        claimantContact: "robert@example.org",
        claimedAmount: "2.500 €",
        costEstimate: "2.500,00 €",
        damagedItem: "Wohnung",
      },
    },
    stage1: {
      completedAt: "2026-11-07T10:30:00Z",
      policyNumber: "GH-4711028",
      incidentDate: "2026-11-06",
      reportedAt: "2026-11-07T10:00:00Z",
      damageType: "Wasserschaden",
      description: "Rohrbuch in Wohnung.",
      claimant: {
        name: "Robert Wagner",
        contact: "robert@example.org",
      },
      claimedAmount: 2500.0,
      costEstimate: 2500.0,
      damagedItem: {
        kind: "Wohnung",
        ageYears: 12,
        label: "Wohnraum",
      },
    },
  };

  const html = run(emptyNoteCase);

  // Check that "undefined" does NOT appear in the HTML
  assert.doesNotMatch(html, /undefined/i);

  // Check that the trace entry with empty note is still visible
  assert.match(html, /Stage 1/i);
  assert.match(html, /erfasst/);

  // Check that the claim ID is present
  assert.match(html, /SCH-2026-00108/);
});

test("[T5-REQ-006] Ablehnungsgründe mit Sonderzeichen werden korrekt angezeigt", async () => {
  // T5-REQ-006 Criterion 4: Given a rejection reason with special characters like "<", ">", or "&".
  // When I open the detail view, then these characters are displayed correctly and do not break the page.
  const specialCharsCase: Claim = {
    claimId: "SCH-2026-00109",
    meta: {
      contractVersion: "1.1.0",
      createdAt: "2026-11-08T09:00:00Z",
      currentStage: 2,
      testCase: "Ablehnungskandidat",
    },
    trace: [
      {
        stage: 1,
        at: "2026-11-08T09:30:00Z",
        action: "erfasst",
        note: "Schaden erfasst.",
      },
      {
        stage: 2,
        at: "2026-11-08T13:45:00Z",
        action: "geprüft",
        note: "Ausschluss & Klausel prüfen.",
      },
    ],
    report: {
      receivedAt: "2026-11-08T09:00:00Z",
      channel: "Formular",
      answers: {
        policyNumber: "gh 4711029",
        incidentDate: "7.11.2026",
        description: "Schaden mit < und > und & Zeichen.",
        claimantName: "Lisa Fischer",
        claimantContact: "lisa@example.org",
        claimedAmount: "1.200 €",
        costEstimate: "1.200,00 €",
        damagedItem: "Möbel",
      },
    },
    stage1: {
      completedAt: "2026-11-08T09:30:00Z",
      policyNumber: "GH-4711029",
      incidentDate: "2026-11-07",
      reportedAt: "2026-11-08T09:00:00Z",
      damageType: "Sachschaden",
      description: "Schaden mit < und > und & Zeichen.",
      claimant: {
        name: "Lisa Fischer",
        contact: "lisa@example.org",
      },
      claimedAmount: 1200.0,
      costEstimate: 1200.0,
      damagedItem: {
        kind: "Möbel",
        ageYears: 5,
        label: "Schrank",
      },
    },
    stage2: {
      completedAt: "2026-11-08T13:45:00Z",
      coverageDecision: "nicht gedeckt",
      reasoning: "Ausgeschlossen unter Klausel 2.3: <nicht versichert> ist alles, was < bestimmte Höhe & Schäden betrifft.",
      deductible: 250.0,
    },
  };

  const html = run(specialCharsCase);

  // Check that the HTML is valid and contains the rejection notice
  assert.match(html, /background-color:\s*red|background.*red/i);

  // Check that the rejection reason with special characters appears in the HTML
  // The characters should appear as-is in the HTML output (not escaped)
  assert.match(html, /nicht versichert/);
  assert.match(html, /bestimmte Höhe/);

  // Check that the HTML still contains expected structure elements
  assert.match(html, /Ablehnung/i);

  // Check that the claim ID is correct
  assert.match(html, /SCH-2026-00109/);

  // Check that the HTML is not broken by parsing the entire structure
  assert.match(html, /<\/html>/);
});
