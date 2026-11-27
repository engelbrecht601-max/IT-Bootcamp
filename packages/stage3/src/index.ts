import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// T3-REQ-002: Schmerzensgeld-Tabelle der Fachperson
const PAIN_TABLE: { pattern: RegExp; label: string; amount: number }[] = [
  { pattern: /handgelenk/i, label: "Handgelenk", amount: 3000 },
  { pattern: /\barm\b/i, label: "Arm", amount: 3000 },
  { pattern: /prellung/i, label: "Prellung", amount: 500 },
];

function painAndSufferingFor(injury: string) {
  return PAIN_TABLE.find((e) => e.pattern.test(injury));
}

// T3-REQ-002: Winterdienst an Mieter übertragen → Versicherungsnehmer trägt 50 %, sonst 100 %
function liabilityQuoteFor(hints: string[]): number {
  return hints.some((h) => /winterdienst/i.test(h) && /übertragen/i.test(h)) ? 0.5 : 1;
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

  // T3-REQ-003: Bewertung bei nicht gedecktem Schaden
  const coverageDecision = claim.stage2?.coverageDecision as string | undefined;
  if (coverageDecision === "nicht gedeckt") {
    const claimedAmount = claim.stage1?.claimedAmount as number | undefined;
    stage3.assessedAmount = 0;
    stage3.calculation = `Forderung ${formatCurrency(claimedAmount ?? 0)} € − nicht gedeckt, anerkannt 0,00 €`;
  }

  // T3-REQ-001: Sachschadenbewertung mit Kostenvoranschlag und Selbstbehalt
  const costEstimate = claim.stage1?.costEstimate as number | undefined;
  if (costEstimate !== undefined && costEstimate !== null && coverageDecision !== "nicht gedeckt") {
    const assessedAmount = costEstimate - deductible;
    stage3.assessedAmount = assessedAmount;
    stage3.calculation = `${formatCurrency(costEstimate)} € KVA − ${formatCurrency(deductible)} € SB = ${formatCurrency(assessedAmount)} €`;
  }

  // T3-REQ-002: Personenschadenbewertung nach Fachperson-Prozess
  // Schmerzensgeld aus der Verletzung (stage1.injury), Haftungsquote aus den Hinweisen (stage2.hints).
  // T3-REQ-004: Mit Forderungs-Deckel, wenn claimedAmount vorhanden ist
  if (coverageDecision !== "nicht gedeckt") {
    const injury = claim.stage1?.injury as string | undefined;
    const entry = injury ? painAndSufferingFor(injury) : undefined;

    if (entry) {
      const hints = (claim.stage2?.hints as string[] | undefined) ?? [];
      const quote = liabilityQuoteFor(hints);
      const afterHaftung = entry.amount * quote;
      const claimedAmount = claim.stage1?.claimedAmount as number | undefined;

      let afterDeckel = afterHaftung;
      let calculation: string;

      if (claimedAmount !== undefined && claimedAmount !== null) {
        // T3-REQ-004: Forderungs-Deckel anwenden
        afterDeckel = Math.min(afterHaftung, claimedAmount);
        const finalAmount = Math.max(0, afterDeckel - deductible);
        stage3.assessedAmount = finalAmount;
        const cappedText = afterHaftung > claimedAmount ? ` → gedeckelt auf Forderung ${formatCurrency(claimedAmount)} €` : '';
        calculation = `${formatCurrency(entry.amount)} € Schmerzensgeld (${entry.label}) × ${Math.round(quote * 100)} % Haftungsquote = ${formatCurrency(afterHaftung)} €${cappedText} − ${formatCurrency(deductible)} € SB = ${formatCurrency(finalAmount)} €`;
      } else {
        // T3-REQ-002: Ohne Forderungs-Deckel
        const finalAmount = Math.max(0, afterDeckel - deductible);
        stage3.assessedAmount = finalAmount;
        calculation = `${formatCurrency(entry.amount)} € Schmerzensgeld (${entry.label}) × ${Math.round(quote * 100)} % Haftungsquote = ${formatCurrency(afterHaftung)} € − ${formatCurrency(deductible)} € SB = ${formatCurrency(finalAmount)} €`;
      }

      stage3.calculation = calculation;
    }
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
