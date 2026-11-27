import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Stage 3: Schadenbewertung.
 * Ermittelt die Höhe des ersatzfähigen Schadens.
 *
 * Regeln: schreibt nur in `claim.stage3`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Regulierung (Task 4).
 */
export function run(claim: Claim): Claim {
  const deductible = claim.stage2?.deductible as number;
  const now = new Date().toISOString();

  const stage3: Record<string, unknown> = {
    ...claim.stage3,
    completedAt: now,
    provisional: false,
  };

  // T3-REQ-001: Sachschadenbewertung mit Kostenvoranschlag und Selbstbehalt
  const costEstimate = claim.stage1?.costEstimate as number | undefined;
  if (costEstimate !== undefined && costEstimate !== null) {
    const assessedAmount = costEstimate - deductible;
    stage3.assessedAmount = assessedAmount;
    stage3.calculation = `${formatCurrency(costEstimate)} € KVA − ${formatCurrency(deductible)} € SB = ${formatCurrency(assessedAmount)} €`;
  }

  // T3-REQ-002: Personenschadenbewertung nach Fachperson-Prozess
  const schmerzensgeldAmount = (claim.stage2 as any)?.schmerzensgeldAmount as number | undefined;
  const haftungsquotePercent = (claim.stage2 as any)?.haftungsquotePercent as number | undefined;

  if (schmerzensgeldAmount !== undefined && schmerzensgeldAmount !== null && haftungsquotePercent !== undefined && haftungsquotePercent !== null) {
    const afterHaftung = schmerzensgeldAmount * haftungsquotePercent;
    const assessedAmount = afterHaftung - deductible;
    const finalAmount = Math.max(0, assessedAmount);

    stage3.assessedAmount = finalAmount;
    stage3.calculation = `${formatCurrency(schmerzensgeldAmount)} € Schmerzensgeld × ${(haftungsquotePercent * 100).toFixed(0)} % Haftungsquote = ${formatCurrency(afterHaftung)} € − ${formatCurrency(deductible)} € SB = ${formatCurrency(finalAmount)} €`;
  }

  const updated = {
    ...claim,
    meta: {
      ...claim.meta,
      currentStage: 4 as const,
    },
    stage3,
    trace: [
      ...claim.trace,
      {
        stage: 3 as const,
        at: now,
        action: "bewertet" as const,
      },
    ],
  };

  return updated;
}
