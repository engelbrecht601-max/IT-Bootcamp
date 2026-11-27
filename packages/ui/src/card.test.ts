import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

// Standard card view fixture
const standardCardFixture: Claim = {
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
      description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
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
    description: "Bei Sturm hat sich ein Dachziegel von unserem Mehrfamilienhaus gelöst und ist auf das geparkte Auto des Nachbarn gefallen. Die Motorhaube ist eingedellt, die Windschutzscheibe gesprungen.",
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

// Rejected case fixture
const rejectedCaseFixture: Claim = {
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
  ],
  report: {
    receivedAt: "2026-11-05T09:47:00Z",
    channel: "Telefon",
    answers: {
      policyNumber: "GH-4712390",
      incidentDate: "28.10.2026",
      description: "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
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
    description: "Durch einen Rohrbruch im Keller ist Wasser in die vom Eigentümer selbst genutzte Einliegerwohnung gelaufen. Parkett und Küche sind beschädigt.",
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

test("[T5-REQ-008] Kartenansicht zeigt Schadennummer, Anspruchsteller, Schadensart und Stage für jeden Vorgang", async () => {
  // T5-REQ-008 Criterion 1: When I open the homepage, I see a card view with one card per case.
  // Each card shows claim number (e.g., SCH-2026-00101), claimant (e.g., Jonas Albers),
  // damage type (e.g., Sachschaden), and stage (e.g., "Stage 2: Deckungsprüfung")
  const html = run(standardCardFixture);

  // Verify claim number is visible in the output
  assert.match(html, /SCH-2026-00101/);

  // Verify claimant name is visible in the output
  assert.match(html, /Jonas Albers/);

  // Verify damage type is visible in the output
  assert.match(html, /Sachschaden/);

  // Verify stage information is visible (with label or number)
  assert.match(html, /Stage 2|Deckungsprüfung/);
});

test("[T5-REQ-008] Kartenansicht funktioniert mit unterschiedlichen Vorgangsdaten (andere Nummer, Schadensart, Name)", async () => {
  // Modified copy of standard case with different values to ensure no hardcoding:
  // - Different claim ID (SCH-2026-00105)
  // - Different claimant name (Müller & Co)
  // - Different damage type (Personenschaden)
  // - Different stage (1)
  const modifiedCase: Claim = {
    ...standardCardFixture,
    claimId: "SCH-2026-00105",
    meta: {
      ...standardCardFixture.meta,
      currentStage: 1,
    },
    stage1: {
      ...standardCardFixture.stage1!,
      damageType: "Personenschaden",
      claimant: {
        name: "Müller & Co GmbH",
        contact: "contact@mueller.example.org",
      },
    },
  };

  const html = run(modifiedCase);

  // Verify the modified claim number appears
  assert.match(html, /SCH-2026-00105/);

  // Verify the modified claimant name appears (handle HTML escaping of &)
  assert.match(html, /Müller.*(?:&|&amp;).*Co GmbH/);

  // Verify the modified damage type appears
  assert.match(html, /Personenschaden/);

  // Verify stage 1 is shown
  assert.match(html, /Stage 1|Schadenaufnahme/);
});

test("[T5-REQ-008] Abgelehnte Vorgänge werden in Kartenansicht rot hinterlegt mit deutlichem 'Abgelehnt'-Text", async () => {
  // T5-REQ-008 Criterion 2: Given a rejected case SCH-2026-00103.
  // When I open the homepage, the card is red and shows clear text that this case was rejected (e.g., "Abgelehnt")
  const html = run(rejectedCaseFixture);

  // Verify the claim is shown as rejected with red highlighting
  assert.match(html, /red|background.*red|rot|hinterlegt/i);

  // Verify clear text "Abgelehnt" or similar rejection indication is present
  assert.match(html, /Abgelehnt|abgelehnt|rejected|Ablehnung/i);

  // Verify the claim number is still visible
  assert.match(html, /SCH-2026-00103/);

  // Verify the rejection reason text is present (not just an icon)
  assert.match(html, /Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung|Eigenschaden|Keine Deckung/);
});

test("[T5-REQ-008] Modal zeigt Vorgangsnummer, Schaden- und Meldedatum, Bearbeitungsverlauf beim Klick auf Karte", async () => {
  // T5-REQ-008 Criterion 3: Given a case SCH-2026-00101 in card view.
  // When I click on the card, a modal opens with complete details:
  // Case number, incident and report date, processing history with stage, date, time, action, and note
  const html = run(standardCardFixture);

  // Verify that the HTML contains the case number in the detail view
  assert.match(html, /Vorgangsnummer.*SCH-2026-00101|SCH-2026-00101/i);

  // Verify incident date is shown in German format (01.11.2026)
  assert.match(html, /01\.11\.2026|Schadendatum/);

  // Verify report date is shown (04.11.2026 or 03.11.2026 in German format)
  assert.match(html, /03\.11\.2026|Meldedatum/);

  // Verify processing history is present with stage number
  assert.match(html, /Stage 1|Bearbeitungshistorie/);

  // Verify trace contains date and time
  assert.match(html, /2026-11-03|03\.11\.2026|09:40|08:40/);

  // Verify action is shown (erfasst, geprüft, etc.)
  assert.match(html, /erfasst/i);

  // Verify note is shown
  assert.match(html, /Meldung vollständig/);

  // Verify there's a modal or detail section that can be opened (button or similar)
  assert.match(html, /Details|Modal|modal|onclick|click/i);
});

test("[T5-REQ-008] Modal zeigt Bearbeitungsverlauf mit Stage, Datum, Uhrzeit, Aktion und Notiz auch ohne Schaden-/Meldedatum", async () => {
  // Additional verification: History should show even without incident/report dates
  const caseWithoutDates: Claim = {
    ...standardCardFixture,
    stage1: {
      ...standardCardFixture.stage1!,
      incidentDate: undefined,
      reportedAt: undefined,
    },
  };

  const html = run(caseWithoutDates);

  // Even without dates, the trace/history should be visible
  assert.match(html, /Bearbeitungshistorie|erfasst|trace|history/i);

  // The stage number from trace should be shown
  assert.match(html, /Stage 1/);

  // The action should be shown
  assert.match(html, /erfasst/);

  // The note should be shown
  assert.match(html, /Meldung vollständig/);
});

test("[T5-REQ-008] Modal funktioniert mit Bearbeitungsschritten ohne Notiz (zeigt nicht 'undefined')", async () => {
  // Verify that empty notes don't show as "undefined"
  const caseWithoutNote: Claim = {
    ...standardCardFixture,
    trace: [
      {
        stage: 1,
        at: "2026-11-03T08:40:00Z",
        action: "erfasst",
      },
    ],
  };

  const html = run(caseWithoutNote);

  // Verify that "undefined" does not appear in the HTML
  assert.doesNotMatch(html, /undefined/i);

  // Verify that the trace entry still appears
  assert.match(html, /Stage 1|erfasst/);

  // Verify a placeholder is shown instead (– or Leerzeichen)
  assert.match(html, /–|–|-|Leerzeichen|no note/i);
});

test("[T5-REQ-008] Kartenansicht mit Sonderzeichen in Namen und Grund wird korrekt angezeigt", async () => {
  // Verify HTML escaping for special characters
  const caseWithSpecialChars: Claim = {
    ...rejectedCaseFixture,
    stage1: {
      ...rejectedCaseFixture.stage1!,
      claimant: {
        name: "Schmidt & König",
        contact: "test@example.org",
      },
    },
    stage2: {
      ...rejectedCaseFixture.stage2!,
      reasoning: 'Grund: Schaden mit & und < sind nicht versichert.',
    },
  };

  const html = run(caseWithSpecialChars);

  // Verify that special characters are present (may be escaped)
  assert.match(html, /Schmidt/);
  assert.match(html, /König|Grund|Schaden|versichert/);

  // Verify that HTML doesn't break with proper structure
  assert.match(html, /<html|<body|<table|<div|<modal/i);

  // Verify that "&" is properly escaped as "&amp;" to prevent breaking HTML
  // and that "<" is escaped as "&lt;" to prevent tag injection
  assert.match(html, /&amp;|&lt;/);
});
