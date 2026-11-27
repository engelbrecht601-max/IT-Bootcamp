import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Stage 4: Regulierung.
 * Schließt den Vorgang gegenüber den Beteiligten ab.
 *
 * Regeln: schreibt nur in `claim.stage4`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Endzustand der Akte (UI, Task 5).
 */
export function run(claim: Claim): Claim {
  // T4-REQ-001: Create settlement block with payment decision and payout amount
  const now = new Date().toISOString();

  const updatedClaim = structuredClone(claim);

  updatedClaim.stage4 = {
    settlementDecision: "Zahlung",
    payoutAmount: updatedClaim.stage3?.assessedAmount ?? 0,
    completedAt: now,
  };

  // T4-REQ-002: Document coverage reservation if decision was "unter Vorbehalt"
  if (updatedClaim.stage2?.coverageDecision === "unter Vorbehalt" && updatedClaim.stage2?.reasoning) {
    updatedClaim.stage4.coverageNote = updatedClaim.stage2.reasoning;
  }

  // T4-REQ-001: Add trace entry for settlement completion
  updatedClaim.trace.push({
    stage: 4,
    action: "reguliert",
    at: now,
    note: `Zahlung in Höhe von ${updatedClaim.stage4.payoutAmount} € freigegeben.`,
  });

  return updatedClaim;
}
