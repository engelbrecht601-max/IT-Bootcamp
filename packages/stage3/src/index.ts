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
  const { stage1, stage2 } = claim;
  const now = new Date().toISOString();

  // T3-REQ-003: Ablehnungsgründe prüfen
  if (stage1?.damageType === "Sachschaden" && !stage1.costEstimate) {
    return {
      ...claim,
      error: {
        stage: 3,
        code: "missing_cost_estimate",
        message: "Kostenvoranschlag fehlt, beim Anspruchsteller nachfordern",
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: now,
          action: "abgebrochen",
          note: "Kostenvoranschlag fehlt.",
        },
      ],
    };
  }

  // T3-REQ-001: Selbstbehalt von Kostenvoranschlag abziehen
  if (stage1?.costEstimate && stage2?.coverageDecision === "gedeckt") {
    const costEstimate = stage1.costEstimate;
    const deductible = stage2.deductible || 0;
    const assessedAmount = Math.max(0, costEstimate - deductible);

    const fmt = (n: number) => n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
    return {
      ...claim,
      stage3: {
        completedAt: now,
        assessedAmount,
        calculation: `${fmt(costEstimate)} € KVA − ${fmt(deductible)} € SB = ${fmt(assessedAmount)} €`,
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

  // T3-REQ-002: Schmerzensgeld mit Quote und Selbstbehalt abrechnen
  if (stage1?.painAndSuffering && stage2?.coverageDecision && stage2.coverageDecision !== "nicht gedeckt") {
    const painAndSuffering = stage1.painAndSuffering;
    // T3-REQ-002: Use explicit liabilityQuota if provided, otherwise default to 100%
    const liabilityQuota = stage2.liabilityQuota ?? 1.0;
    const deductible = stage2.deductible || 0;
    const afterQuota = painAndSuffering * liabilityQuota;
    const assessedAmount = Math.max(0, afterQuota - deductible);
    const quotaPercent = Math.round(liabilityQuota * 100);

    const fmt = (n: number) => n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
    return {
      ...claim,
      stage3: {
        completedAt: now,
        assessedAmount,
        calculation: `${fmt(painAndSuffering)} € × ${quotaPercent} % = ${fmt(afterQuota)} € − ${fmt(deductible)} € SB = ${fmt(assessedAmount)} €`,
        provisional: false,
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: now,
          action: "bewertet",
          note: "Schmerzensgeld mit Quote und Selbstbehalt abgerechnet.",
        },
      ],
      meta: {
        ...claim.meta,
        currentStage: 4,
      },
    };
  }

  // Handle cases without coverage
  if (stage2?.coverageDecision === "nicht gedeckt") {
    return {
      ...claim,
      stage3: {
        completedAt: now,
        assessedAmount: 0,
        calculation: "keine Bewertung mangels Deckung",
        provisional: false,
      },
      trace: [
        ...claim.trace,
        {
          stage: 3,
          at: now,
          action: "bewertet",
          note: "Schaden nicht gedeckt.",
        },
      ],
      meta: {
        ...claim.meta,
        currentStage: 4,
      },
    };
  }

  return claim;
}
