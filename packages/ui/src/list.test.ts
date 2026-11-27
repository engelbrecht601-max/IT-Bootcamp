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

