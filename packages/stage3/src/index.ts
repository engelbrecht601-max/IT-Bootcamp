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
  // T3-REQ-001: Selbstbehalt von Kostenvoranschlag abziehen
  const { stage1, stage2 } = claim;

  if (!stage1?.costEstimate || stage2?.coverageDecision !== "gedeckt") {
    return claim;
  }

  const costEstimate = stage1.costEstimate;
  const deductible = stage2.deductible || 0;
  const assessedAmount = Math.max(0, costEstimate - deductible);

  const now = new Date().toISOString();

  return {
    ...claim,
    stage3: {
      completedAt: now,
      assessedAmount,
      calculation: `${costEstimate.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € KVA − ${deductible.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € SB = ${assessedAmount.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`,
      provisional: false,
    },
    trace: [
      ...claim.trace,
      {
        stage: 3,
        at: now,
        action: "bewertet",
        note: "Selbstbehalt abgezogen.",
      },
    ],
    meta: {
      ...claim.meta,
      currentStage: 4,
    },
  };
}
