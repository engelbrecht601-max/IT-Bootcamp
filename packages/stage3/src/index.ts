import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

// T3-REQ-002: Tabelle für Personenschäden nach Verletzungsart (in EUR)
// T3-REQ-005: Nur Interview-Einträge
const injuryAmounts: Record<string, number> = {
  "Handgelenk gebrochen": 3000,
  "gebrochener Arm": 3000,
  "gebrochenes Handgelenk": 3000,
  "Prellung": 500,
  "Prellungen": 500,
};

function getInjuryAmount(injury: string | undefined): number | null {
  if (!injury) return null;
  return injuryAmounts[injury] ?? null;
}

/**
 * Stage 3: Schadenbewertung.
 * Ermittelt die Höhe des ersatzfähigen Schadens.
 *
 * Regeln: schreibt nur in `claim.stage3`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Regulierung (Task 4).
 */
export function run(claim: Claim): Claim {
  const costEstimate = claim.stage1?.costEstimate as number | undefined;
  const injury = claim.stage1?.injury as string | undefined;
  const lossOfEarnings = claim.stage1?.lossOfEarnings as
    | { amount: number; proofProvided: boolean }
    | undefined;
  const submittedDocuments = claim.stage1?.submittedDocuments as string[] | undefined;
  const deductible = claim.stage2?.deductible as number | undefined;
  const coverageDecision = claim.stage2?.coverageDecision as string | undefined;
  // T3-REQ-008: Gutachterbericht erfassen und bewerten
  const expertAssessment = claim.stage3?.expertAssessment as
    | { repairCosts?: number; isTotalLoss?: boolean; devaluation?: number }
    | undefined;

  // T3-REQ-003: Nichtdeckung – keine Bewertung
  if (coverageDecision === "nicht gedeckt") {
    return {
      ...claim,
      stage3: {
        ...claim.stage3,
        assessedAmount: 0,
        calculation: "Keine Bewertung mangels Deckung.",
        completedAt: new Date().toISOString(),
        provisional: false,
        // T3-REQ-006: Beweissicherung dokumentieren
        ...(submittedDocuments && { submittedDocuments }),
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: new Date().toISOString(),
          action: "bewertet",
          note: "Schaden nicht gedeckt; Bewertung 0 €.",
        },
      ],
      meta: {
        ...claim.meta,
        currentStage: 4,
      },
    };
  }

  // T3-REQ-008: Gutachterbericht erfassen und bewerten
  if (expertAssessment?.repairCosts !== undefined || expertAssessment?.isTotalLoss) {
    const fmt = (n: number) =>
      new Intl.NumberFormat("de-DE").format(n);

    let assessedAmount: number;
    let calculation: string;
    let description: string;

    if (expertAssessment.isTotalLoss) {
      // Totalschaden: Reparaturkosten = Zeitwert
      const timeValue = expertAssessment.repairCosts ?? 0;
      assessedAmount = timeValue - (deductible ?? 0);
      calculation = `Totalschaden: ${fmt(timeValue)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;
      description = `Sachschaden als Totalschaden bewertet auf ${assessedAmount} € (Zeitwert ${timeValue} € − Selbstbehalt ${deductible ?? 0} €).`;
    } else if (expertAssessment.devaluation !== undefined && expertAssessment.devaluation > 0) {
      // Mit Wertminderung: Reparaturkosten + Wertminderung - Selbstbehalt
      const repairCosts = expertAssessment.repairCosts ?? 0;
      const totalBeforeDeductible = repairCosts + expertAssessment.devaluation;
      assessedAmount = totalBeforeDeductible - (deductible ?? 0);
      calculation = `mit Wertminderung: ${fmt(repairCosts)} + ${fmt(expertAssessment.devaluation)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;
      description = `Sachschaden mit Wertminderung bewertet auf ${assessedAmount} € (Reparaturkosten ${repairCosts} € + Wertminderung ${expertAssessment.devaluation} € − Selbstbehalt ${deductible ?? 0} €).`;
    } else {
      // Nur Reparaturkosten
      const repairCosts = expertAssessment.repairCosts ?? 0;
      assessedAmount = repairCosts - (deductible ?? 0);
      calculation = `Gutachterbericht: ${fmt(repairCosts)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;
      description = `Sachschaden nach Gutachterbericht bewertet auf ${assessedAmount} € (Reparaturkosten ${repairCosts} € − Selbstbehalt ${deductible ?? 0} €).`;
    }

    return {
      ...claim,
      stage3: {
        ...claim.stage3,
        assessedAmount,
        calculation,
        completedAt: new Date().toISOString(),
        provisional: false,
        // T3-REQ-006: Beweissicherung dokumentieren
        ...(submittedDocuments && { submittedDocuments }),
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: new Date().toISOString(),
          action: "bewertet",
          note: description,
        },
      ],
      meta: {
        ...claim.meta,
        currentStage: 4,
      },
    };
  }

  // T3-REQ-001: Sachschaden bewerten – Kostenvoranschlag minus Selbstbehalt
  if (costEstimate) {
    const assessedAmount = costEstimate - (deductible ?? 0);
    const fmt = (n: number) =>
      new Intl.NumberFormat("de-DE").format(n);
    const calculation = `${fmt(costEstimate)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;
    // T3-REQ-007: Sachschaden über 5.000 € als vorläufig markieren
    const provisional = costEstimate > 5000;

    return {
      ...claim,
      stage3: {
        ...claim.stage3,
        assessedAmount,
        calculation,
        completedAt: new Date().toISOString(),
        provisional,
        // T3-REQ-006: Beweissicherung dokumentieren
        ...(submittedDocuments && { submittedDocuments }),
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: new Date().toISOString(),
          action: "bewertet",
          note: `Sachschaden bewertet auf ${assessedAmount} € (Kostenvoranschlag ${costEstimate} € − Selbstbehalt ${deductible ?? 0} €).`,
        },
      ],
      meta: {
        ...claim.meta,
        currentStage: 4,
      },
    };
  }

  // T3-REQ-004: Verdienstausfall bei Personenschaden – mit Nachweis
  // T3-REQ-002: Personenschaden unter Vorbehalt – vorläufig bewerten
  if (injury && (coverageDecision === "unter Vorbehalt" || coverageDecision === "gedeckt")) {
    const baseAmount = getInjuryAmount(injury);

    if (baseAmount !== null) {
      const earningsAmount = lossOfEarnings?.proofProvided ? lossOfEarnings.amount : 0;
      // T3-REQ-004: Verdienstausfall mit Nachweis addieren
      const totalBeforeDeductible = baseAmount + earningsAmount;
      const assessedAmount = totalBeforeDeductible - (deductible ?? 0);
      const fmt = (n: number) =>
        new Intl.NumberFormat("de-DE").format(n);

      let calculation: string;
      if (earningsAmount > 0) {
        // T3-REQ-004: Berechnung dokumentiert mit Verdienstausfall
        calculation = `${fmt(baseAmount)} + ${fmt(earningsAmount)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;
      } else {
        calculation = `${fmt(baseAmount)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;
      }

      const provisional = coverageDecision === "unter Vorbehalt";

      return {
        ...claim,
        stage3: {
          ...claim.stage3,
          assessedAmount,
          calculation,
          completedAt: new Date().toISOString(),
          provisional,
          // T3-REQ-006: Beweissicherung dokumentieren
          ...(submittedDocuments && { submittedDocuments }),
        },
        trace: [
          ...claim.trace,
          {
            stage: 3,
            at: new Date().toISOString(),
            action: "bewertet",
            note: `Personenschaden bewertet auf ${assessedAmount} € (Tabellenbetrag ${baseAmount} €${earningsAmount > 0 ? ` + Verdienstausfall ${earningsAmount} €` : ""} − Selbstbehalt ${deductible ?? 0} €).${provisional ? " Bewertung unter Vorbehalt." : ""}`,
          },
        ],
        meta: {
          ...claim.meta,
          currentStage: 4,
        },
      };
    }
  }

  return {
    ...claim,
    stage3: {
      ...claim.stage3,
      // T3-REQ-006: Beweissicherung dokumentieren
      ...(submittedDocuments && { submittedDocuments }),
    },
    error: {
      stage: 3,
      code: "UNSUPPORTED_DAMAGE_TYPE",
      message:
        "Personenschaden oder Schaden ohne Kostenvoranschlag; nicht behandelt.",
    },
    trace: [
      ...claim.trace,
      {
        stage: 3,
        at: new Date().toISOString(),
        action: "abgebrochen",
        note: "Schaden nicht im Scope dieser Anforderungen.",
      },
    ],
  };
}
