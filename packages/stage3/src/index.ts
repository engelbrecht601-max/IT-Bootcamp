import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Stage 3: Schadenbewertung.
 * Ermittelt die Höhe des ersatzfähigen Schadens.
 *
 * Regeln: schreibt nur in `claim.stage3`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Regulierung (Task 4).
 */
export function run(claim: Claim): Claim {
  // T3-REQ-001: Sachschaden bewerten – Kostenvoranschlag minus Selbstbehalt
  const costEstimate = claim.stage1?.costEstimate as number | undefined;
  const deductible = claim.stage2?.deductible as number | undefined;

  if (!costEstimate) {
    return {
      ...claim,
      error: {
        stage: 3,
        code: "UNSUPPORTED_DAMAGE_TYPE",
        message:
          "Personenschaden oder Schaden ohne Kostenvoranschlag; nicht behandelt durch T3-REQ-001.",
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: new Date().toISOString(),
          action: "abgebrochen",
          note: "Personenschaden; nicht im Scope dieser Anforderung.",
        },
      ],
    };
  }

  const assessedAmount = costEstimate - (deductible ?? 0);
  const fmt = (n: number) =>
    new Intl.NumberFormat("de-DE").format(n);
  const calculation = `${fmt(costEstimate)} − ${fmt(deductible ?? 0)} = ${fmt(assessedAmount)}`;

  return {
    ...claim,
    stage3: {
      ...claim.stage3,
      assessedAmount,
      calculation,
      completedAt: new Date().toISOString(),
      provisional: false,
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
