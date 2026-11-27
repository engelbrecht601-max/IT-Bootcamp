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
  // T4-REQ-001: Freigabe zur Zahlung
  // T4-REQ-002: Zahlung mit Deckung unter Vorbehalt
  // T4-REQ-003: Ablehnung bei fehlender Deckung oder Betrag 0
  // T4-REQ-004: Freigabegrenze bei 10.000 €
  const updated = { ...claim };
  const now = new Date().toISOString();

  const coverage = updated.stage2?.coverageDecision;
  const isProvisional = updated.stage3?.provisional === true;
  const amount = (updated.stage3?.assessedAmount as number) ?? 0;
  const reasoning = (updated.stage2?.reasoning as string) || "";

  // T4-REQ-006: Check if assessment is provisional (incomplete) - must return to assessment
  if (isProvisional) {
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

  // Check for rejection cases: no coverage or amount is 0 or less
  const isRejection = amount <= 0 || (coverage !== "gedeckt" && coverage !== "unter Vorbehalt");

  if (isRejection) {
    // T4-REQ-003: Reject claim and create rejection notice
    if (!updated.stage4) {
      updated.stage4 = {};
    }
    updated.stage4.settlementDecision = "Ablehnung";
    updated.stage4.rejectionReason = reasoning;
    updated.stage4.completedAt = now;

    // T4-REQ-005: Create rejection letter with claim number, reason and objection period
    const claimNumber = updated.claimId || "Unbekannt";
    updated.stage4.rejectionLetter = `Sehr geehrter Versicherungsnehmer,

Ihren Schadensersatzanspruch für den Schaden mit der Nummer ${claimNumber} können wir leider nicht übernehmen.

Grund: ${reasoning}

Sie haben das Recht, innerhalb von 1 Monat Widerspruch gegen diese Entscheidung einzulegen.

Mit freundlichen Grüßen,
Versicherungsgesellschaft`;

    updated.trace.push({
      stage: 4,
      at: now,
      action: "reguliert",
    });

    updated.meta.currentStage = 4;
    return updated;
  }

  // All conditions met: approve for payment
  if (!updated.stage4) {
    updated.stage4 = {};
  }

  // T4-REQ-001, T4-REQ-002: Document payee for settlement
  updated.stage4.payee = (updated.stage1?.claimant?.contact as string | undefined) || "";

  // T4-REQ-004: Check amount threshold for release authority
  if (amount > 10000) {
    // Amount exceeds threshold: requires second approval
    updated.stage4.settlementDecision = "in Freigabe";
  } else {
    // Amount within threshold: direct payment authorization
    updated.stage4.settlementDecision = "Zahlung";
    updated.stage4.payoutAmount = amount;
  }

  updated.stage4.completedAt = now;

  updated.trace.push({
    stage: 4,
    at: now,
    action: "reguliert",
  });

  updated.meta.currentStage = 4;

  return updated;
}
