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
  // T4-REQ-001: Freigabe eines Falles bis 10.000€
  const stage2 = claim.stage2 as Record<string, unknown>;
  const stage3 = claim.stage3 as Record<string, unknown>;

  const coverageDecision = stage2?.coverageDecision as string;
  const isProvisional = stage3?.provisional as boolean;
  const assessedAmount = stage3?.assessedAmount as number;

  // Check conditions for settlement approval
  const isGedeckt = coverageDecision === "gedeckt";
  const isAssessmentComplete = !isProvisional;
  const hasAmount = assessedAmount && assessedAmount > 0;
  const withinLimit = assessedAmount <= 10000;
  const hasRecipient = !!(claim.stage1 as Record<string, unknown>)?.claimant?.name;

  if (isGedeckt && isAssessmentComplete && hasAmount && withinLimit && hasRecipient) {
    // Approve settlement
    const now = new Date().toISOString();
    const recipient = (claim.stage1 as Record<string, unknown>)?.claimant?.name || "Anspruchsteller";

    claim.stage4 = {
      settlementDecision: "Zahlung",
      payoutAmount: assessedAmount,
      recipient: recipient,
      completedAt: now,
    };

    // Add trace entry
    claim.trace.push({
      stage: 4,
      at: now,
      action: "reguliert",
      note: `Zahlung freigegeben für ${(claim.stage1 as Record<string, unknown>)?.claimant?.name || "Anspruchsteller"}.`,
    });

    // Update current stage
    claim.meta.currentStage = 4;

    return claim;
  }

  throw new Error(`Stage 4 ist noch nicht implementiert (${claim.claimId}).`);
}
