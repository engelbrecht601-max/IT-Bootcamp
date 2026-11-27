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
  const now = new Date().toISOString();

  // Check if coverage is confirmed or conditional
  const coverage = updated.stage2?.coverageDecision;
  if (coverage !== "gedeckt" && coverage !== "unter Vorbehalt") {
    updated.error = {
      stage: 4,
      code: "ABLEHNUNG",
      message: "Deckung ist nicht vorhanden",
    };
    updated.trace.push({
      stage: 4,
      at: now,
      action: "abgebrochen",
    });
    return updated;
  }

  // Check if assessment is not provisional (complete)
  if (updated.stage3?.provisional === true) {
    updated.error = {
      stage: 4,
      code: "RUECKGABE_BEWERTUNG",
      message: "Bewertung ist noch nicht abgeschlossen",
    };
    updated.trace.push({
      stage: 4,
      at: now,
      action: "abgebrochen",
    });
    return updated;
  }

  // Check if amount is greater than 0
  const amount = (updated.stage3?.assessedAmount as number) ?? 0;
  if (amount <= 0) {
    updated.error = {
      stage: 4,
      code: "ABLEHNUNG",
      message: "Betrag ist nicht größer als 0",
    };
    updated.trace.push({
      stage: 4,
      at: now,
      action: "abgebrochen",
    });
    return updated;
  }

  // All conditions met: approve for payment
  if (!updated.stage4) {
    updated.stage4 = {};
  }

  // T4-REQ-002: Document payee for settlement
  updated.stage4.payee = (updated.stage1?.claimant?.contact as string | undefined) || "";
  updated.stage4.settlementDecision = "Zahlung";
  updated.stage4.payoutAmount = amount;
  updated.stage4.completedAt = now;

  updated.trace.push({
    stage: 4,
    at: now,
    action: "reguliert",
  });

  updated.meta.currentStage = 4;

  return updated;
}
