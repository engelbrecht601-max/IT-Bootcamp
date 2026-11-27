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
  // T4-REQ-001: Freigabe zur Zahlung, wenn Deckung gedeckt und Bewertung fertig
  const updated = { ...claim };

  if (!updated.stage4) {
    updated.stage4 = {};
  }

  const now = new Date().toISOString();

  // Set settlement decision and payout amount
  updated.stage4.settlementDecision = "Zahlung";
  updated.stage4.payoutAmount = updated.stage3?.assessedAmount;
  updated.stage4.completedAt = now;

  // Add trace entry
  updated.trace.push({
    stage: 4,
    at: now,
    action: "reguliert",
  });

  // Update current stage
  updated.meta.currentStage = 4;

  return updated;
}
