import { test, describe } from "node:test";
import assert from "node:assert";
import { run } from "./index.js";
import type { Claim } from "./claim.js";

describe("[T3-REQ-001] Selbstbehalt von Kostenvoranschlag abziehen", () => {
  test("zieht den Selbstbehalt vom Kostenvoranschlag ab", () => {
    const claim: Claim = {
      claimId: "test-001",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 2340,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 2090);
  });

  test("lässt den Betrag nicht unter 0 € fallen", () => {
    const claim: Claim = {
      claimId: "test-002",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 100,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 0);
  });

  test("hängt einen Trace-Eintrag an", () => {
    const claim: Claim = {
      claimId: "test-003",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 1000,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 100,
      },
    };

    const result = run(claim);

    assert(result.trace.length > claim.trace.length);
    assert.strictEqual(result.trace[result.trace.length - 1]?.stage, 3);
    assert.strictEqual(result.trace[result.trace.length - 1]?.action, "bewertet");
  });

  test("setzt currentStage auf 4", () => {
    const claim: Claim = {
      claimId: "test-004",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        costEstimate: 500,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 50,
      },
    };

    const result = run(claim);

    assert.strictEqual(result.meta.currentStage, 4);
  });
});

describe("[T3-REQ-002] Schmerzensgeld mit Quote und Selbstbehalt abrechnen", () => {
  test("berechnet Schmerzensgeld mit 50% Haftungsquote und Selbstbehalt", () => {
    const claim: Claim = {
      claimId: "test-005",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Handgelenk gebrochen",
        painAndSuffering: 500,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 250,
        liabilityQuota: 0.5,
        hints: ["Winterdienst war per Mietvertrag an die Mieter übertragen."],
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 0);
  });

  test("enthält die korrekte Berechnung als Text", () => {
    const claim: Claim = {
      claimId: "test-006",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Handgelenk gebrochen",
        painAndSuffering: 500,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 250,
        hints: ["Winterdienst war per Mietvertrag an die Mieter übertragen."],
      },
    };

    const result = run(claim);

    assert(result.stage3?.calculation);
    assert(result.stage3.calculation.includes("500"));
    assert(result.stage3.calculation.includes("50"));
    assert(result.stage3.calculation.includes("250"));
  });

  test("lässt den Betrag nicht unter 0 € fallen", () => {
    const claim: Claim = {
      claimId: "test-007",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Schürfwunde",
        painAndSuffering: 100,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 250,
        hints: ["Winterdienst war übertragen."],
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 0);
  });

  test("[T3-REQ-002] ohne explizite Haftungsquote bei 'unter Vorbehalt': 1000 € Schmerzensgeld, 100 € SB ergibt 900 €", () => {
    const claim: Claim = {
      claimId: "test-008",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Bruch",
        painAndSuffering: 1000,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 100,
        hints: ["Winterdienst war übertragen."],
      },
    };

    const result = run(claim);

    // T3-REQ-002 Kriterium 5-7: ohne Haftungsquote → 1000 € × 100 % = 1000 € − 100 € SB = 900 €
    assert.strictEqual(result.stage3?.assessedAmount, 900);
    assert(result.stage3?.calculation);
    assert(result.stage3?.calculation.includes("100"));
  });

  test("hängt einen Trace-Eintrag mit Action 'bewertet' an", () => {
    const claim: Claim = {
      claimId: "test-009",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Handgelenk gebrochen",
        painAndSuffering: 500,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 250,
        hints: ["Winterdienst war übertragen."],
      },
    };

    const result = run(claim);

    assert(result.trace.length > claim.trace.length);
    const lastTrace = result.trace[result.trace.length - 1];
    assert.strictEqual(lastTrace?.stage, 3);
    assert.strictEqual(lastTrace?.action, "bewertet");
  });

  test("[T3-REQ-002] mit explizit gesetzter Haftungsquote 50% rechnet korrekt", () => {
    const claim: Claim = {
      claimId: "test-010",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Schädel-Hirn-Trauma",
        painAndSuffering: 500,
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
        liabilityQuota: 0.5,
        hints: ["Winterdienst war per Mietvertrag an die Mieter übertragen."],
      },
    };

    const result = run(claim);

    assert.strictEqual(result.stage3?.assessedAmount, 0);
    assert(result.stage3?.calculation?.includes("500"));
    assert(result.stage3?.calculation?.includes("50"));
    assert(result.stage3?.calculation?.includes("250"));
  });

  test("[T3-REQ-002] mit explizit gesetzter Quote 75% rechnet korrekt", () => {
    const claim: Claim = {
      claimId: "test-011",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Verbrühung",
        painAndSuffering: 1000,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 100,
        liabilityQuota: 0.75,
        hints: ["Mitverantwortung des Geschädigten"],
      },
    };

    const result = run(claim);

    // 1000 * 0.75 = 750, 750 - 100 = 650
    assert.strictEqual(result.stage3?.assessedAmount, 650);
    assert(result.stage3?.calculation?.includes("750"));
    assert(result.stage3?.calculation?.includes("650"));
  });

  test("[T3-REQ-002] mit Fallback-Quote und beliebigen Werten: 2000 € Schmerzensgeld, 25% Quote, 500 € SB ergibt 0 €", () => {
    const claim: Claim = {
      claimId: "test-012",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Beckenbruch",
        painAndSuffering: 2000,
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 500,
        liabilityQuota: 0.25,
      },
    };

    const result = run(claim);

    // 2000 * 0.25 = 500, 500 - 500 = 0
    assert.strictEqual(result.stage3?.assessedAmount, 0);
  });

  test("[T3-REQ-002] mit modifizierter Musterakte: 2500 € Schmerzensgeld, 40% Quote, 200 € SB ergibt 800 €", () => {
    const claim: Claim = {
      claimId: "test-013",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Verbrühung",
        painAndSuffering: 2500,
      },
      stage2: {
        coverageDecision: "unter Vorbehalt",
        deductible: 200,
        liabilityQuota: 0.4,
      },
    };

    const result = run(claim);

    // 2500 * 0.4 = 1000, 1000 - 200 = 800
    assert.strictEqual(result.stage3?.assessedAmount, 800);
    assert(result.stage3?.calculation);
    assert(result.stage3?.calculation?.includes("40"));
  });

  test("[T3-REQ-002] ohne Haftungsquote: 1000 € Schmerzensgeld, keine Quote, 100 € SB ergibt 900 €", () => {
    const claim: Claim = {
      claimId: "test-014",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        injury: "Handgelenk gebrochen",
        painAndSuffering: 1000,
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 100,
      },
    };

    const result = run(claim);

    // T3-REQ-002 Kriterium 5-7: 1000 € × 100% = 1000 € − 100 € SB = 900 €
    assert.strictEqual(result.stage3?.assessedAmount, 900);
    assert(result.stage3?.calculation);
    assert(result.stage3?.calculation?.includes("1000"));
    assert(result.stage3?.calculation?.includes("100"));
  });

  test("[T3-REQ-002] modifizierte Grenzfall-Akte: Personenschaden mit Schmerzensgeld 1500 €, keine Quote, 250 € SB ergibt 1250 €", () => {
    // Basierend auf grenzfall.json aus fixtures/2-3/, erweitert um painAndSuffering
    const claim: Claim = {
      claimId: "SCH-2026-00102-modified",
      meta: {
        contractVersion: "1.1.0",
        createdAt: "2026-11-04T14:05:00Z",
        currentStage: 3,
        testCase: "Grenzfall",
      },
      trace: [
        {
          stage: 1,
          at: "2026-11-04T14:30:00Z",
          action: "erfasst",
          note: "Spätmeldung: rund elf Monate nach dem Schaden.",
        },
        {
          stage: 2,
          at: "2026-11-06T16:20:00Z",
          action: "geprüft",
          note: "Deckung unter Vorbehalt wegen Spätmeldung.",
        },
      ],
      report: {
        receivedAt: "2026-11-04T14:05:00Z",
        channel: "Brief",
        answers: {
          injury: "Handgelenk gebrochen",
        },
      },
      stage1: {
        completedAt: "2026-11-04T14:30:00Z",
        policyNumber: "GH-4711587",
        incidentDate: "2025-12-19",
        reportedAt: "2026-11-04T14:05:00Z",
        damageType: "Personenschaden",
        description: "Ein Paketzusteller ist im letzten Winter gestürzt.",
        claimant: {
          name: "Emre Yıldız",
          contact: "Kanzlei Vogt, kanzlei.vogt@example.org",
        },
        injury: "Handgelenk gebrochen",
        painAndSuffering: 1500,
      },
      stage2: {
        completedAt: "2026-11-06T16:20:00Z",
        coverageDecision: "unter Vorbehalt",
        reasoning: "Der Vertrag bestand am Schadentag, der Schaden ist gedeckt.",
        deductible: 250,
        hints: ["Winterdienst war übertragen."],
      },
    };

    const result = run(claim);

    // T3-REQ-002 Kriterium 5-7: ohne Haftungsquote → 1500 € × 100% = 1500 € − 250 € SB = 1250 €
    assert.strictEqual(result.stage3?.assessedAmount, 1250);
    assert(result.stage3?.calculation);
    assert(result.stage3?.calculation?.includes("1500"));
    assert(result.stage3?.calculation?.includes("100"));
    assert(result.stage3?.calculation?.includes("1250"));
  });
});

describe("[T3-REQ-003] Ablehnungsgründe prüfen", () => {
  test("[T3-REQ-003] Sachschaden ohne Kostenvoranschlag: Fehler mit Nachforderungshinweis", () => {
    // Sachschaden ohne Kostenvoranschlag sollte zur Rückweisung führen
    const claim: Claim = {
      claimId: "test-req-003-001",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        damageType: "Sachschaden",
        damagedItem: "Fenster",
        description: "Fenster beschädigt",
        // costEstimate is missing
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    // Muss einen Error-Block mit der Nachforderung setzen
    assert(result.error, "Should set error block when cost estimate is missing");
    assert.strictEqual(result.error?.message, "Kostenvoranschlag fehlt, beim Anspruchsteller nachfordern");
  });

  test("[T3-REQ-003] Sachschaden mit KVA, aber nicht gedeckt: Betrag 0 € mit Ablehnungsgrund", () => {
    // Basiert auf ablehnungskandidat.json aus fixtures/2-3/
    const claim: Claim = {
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
          note: "Möglicher Eigenschaden",
        },
        {
          stage: 2,
          at: "2026-11-05T14:45:00Z",
          action: "geprüft",
          note: "Keine Deckung: Eigenschaden",
        },
      ],
      stage1: {
        completedAt: "2026-11-05T10:02:00Z",
        damageType: "Sachschaden",
        costEstimate: 8900.0,
        damagedItem: "Einbauküche und Parkett",
      },
      stage2: {
        completedAt: "2026-11-05T14:45:00Z",
        coverageDecision: "nicht gedeckt",
        reasoning: "Der Schaden betrifft die vom Versicherungsnehmer selbst genutzte Wohnung.",
        deductible: 250.0,
      },
    };

    const result = run(claim);

    // Betrag muss 0 € sein
    assert.strictEqual(result.stage3?.assessedAmount, 0);
    // Berechnung/Nachricht muss den Ablehnungsgrund enthalten
    assert(
      result.stage3?.calculation?.includes("keine Bewertung mangels Deckung"),
      "Should include reason for denial in calculation field"
    );
  });

  test("[T3-REQ-003] Sachschaden ohne KVA mit abgewandelten Werten", () => {
    // Mit unterschiedlichen Werten, um zu prüfen, dass nicht nur Musterakte gehandhabt wird
    const claim: Claim = {
      claimId: "test-req-003-003",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        damageType: "Sachschaden",
        damagedItem: "Türrahmen",
        description: "Türrahmen durch Einbruch beschädigt",
        claimant: { name: "Max Mustermann" },
        // costEstimate is missing
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 500,
      },
    };

    const result = run(claim);

    assert(result.error, "Should set error for missing cost estimate");
    assert.strictEqual(result.error?.message, "Kostenvoranschlag fehlt, beim Anspruchsteller nachfordern");
  });

});

describe("[T3-REQ-004] Hohe Kostenvoranschläge als vorläufig bewerten", () => {
  test("[T3-REQ-004] Sachschaden über 5.000 € wird als vorläufig bewertet", () => {
    // T3-REQ-004 Kriterium 1-3: KVA 8.900 € über 5.000 €, SB 250 €
    const claim: Claim = {
      claimId: "test-req-004-001",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        damageType: "Sachschaden",
        costEstimate: 8900,
        damagedItem: "Fassade",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    // Muss als provisional markiert sein
    assert.strictEqual(result.stage3?.provisional, true, "Should mark as provisional when cost estimate > 5000");
    // Betrag muss korrekt berechnet sein: 8900 - 250 = 8650
    assert.strictEqual(result.stage3?.assessedAmount, 8650);
  });

  test("[T3-REQ-004] Sachschaden über 5.000 € enthält Hinweis 'Gutachter beauftragt'", () => {
    // T3-REQ-004 Kriterium 3: Hinweis muss vermerkt sein
    const claim: Claim = {
      claimId: "test-req-004-002",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        damageType: "Sachschaden",
        costEstimate: 8900,
        damagedItem: "Dachschaden",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    // Der Hinweis muss irgendwo im Ergebnis auftauchen (Berechnung oder Trace)
    const hasNote =
      result.stage3?.calculation?.includes("Gutachter beauftragt") ||
      result.trace.some(t => t.note?.includes("Gutachter beauftragt"));

    assert(hasNote, "Should include 'Gutachter beauftragt' in calculation or trace");
  });

  test("[T3-REQ-004] mit modifizierter Musterakte: 7.500 € KVA, 300 € SB ergibt 7.200 € vorläufig", () => {
    // Abgewandelte Werte der Standardakte, um zu prüfen, dass nicht nur die exact gemeldeten Werte gehandhabt werden
    const claim: Claim = {
      claimId: "test-req-004-003",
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
          note: "Meldung vollständig, Kostenvoranschlag vorliegen.",
        },
        {
          stage: 2,
          at: "2026-11-04T10:15:00Z",
          action: "geprüft",
          note: "Deckung bestätigt.",
        },
      ],
      report: {
        receivedAt: "2026-11-03T08:12:00Z",
        channel: "Formular",
        answers: {
          costEstimate: "7.500 € KVA",
        },
      },
      stage1: {
        completedAt: "2026-11-03T08:40:00Z",
        damageType: "Sachschaden",
        costEstimate: 7500,
        damagedItem: "Fassade",
      },
      stage2: {
        completedAt: "2026-11-04T10:15:00Z",
        coverageDecision: "gedeckt",
        deductible: 300,
      },
    };

    const result = run(claim);

    // Betrag: 7500 - 300 = 7200
    assert.strictEqual(result.stage3?.assessedAmount, 7200, "Should calculate 7500 - 300 = 7200");
    assert.strictEqual(result.stage3?.provisional, true, "Should be marked provisional");
  });

  test("[T3-REQ-004] Sachschaden unter 5.000 € wird nicht als vorläufig bewertet", () => {
    // Grenzfall: exakt unter 5.000 €
    const claim: Claim = {
      claimId: "test-req-004-004",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        damageType: "Sachschaden",
        costEstimate: 4999,
        damagedItem: "Fenster",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    // Sollte NICHT als provisional markiert sein
    assert.strictEqual(result.stage3?.provisional, false, "Should NOT be provisional when cost estimate <= 5000");
  });

  test("[T3-REQ-004] Sachschaden genau 5.000 € ist Grenzfall", () => {
    // Grenzfall: exakt 5.000 € - muss geklärt werden, ob dies provisional ist
    const claim: Claim = {
      claimId: "test-req-004-005",
      meta: {
        contractVersion: "1.0",
        currentStage: 2,
        createdAt: "2026-01-01T00:00:00Z",
      },
      trace: [],
      stage1: {
        damageType: "Sachschaden",
        costEstimate: 5000,
        damagedItem: "Dach",
      },
      stage2: {
        coverageDecision: "gedeckt",
        deductible: 250,
      },
    };

    const result = run(claim);

    // Die Anforderung sagt "über 5.000 €", also exakt 5.000 sollte NICHT provisional sein
    assert.strictEqual(result.stage3?.provisional, false, "Cost estimate of exactly 5000 should NOT be provisional");
  });

});
