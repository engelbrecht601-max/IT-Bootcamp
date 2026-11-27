import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Stage 4: Regulierung.
 * Schließt den Vorgang gegenüber den Beteiligten ab.
 *
 * Regeln: schreibt nur in `claim.stage4`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Endzustand der Akte (UI, Task 5).
 */
function generateRejectionLetter(claim: Claim): string {
  const reasoning = claim.stage2?.reasoning || "Keine Deckung.";
  const widerspruchFrist = new Date();
  widerspruchFrist.setMonth(widerspruchFrist.getMonth() + 1);

  return `Ablehnungsschreiben

Schadennummer: ${claim.claimId}

Begründung:
${reasoning}

Sie haben das Recht, innerhalb eines Monats (bis ${widerspruchFrist.toLocaleDateString("de-DE")}) Widerspruch gegen diese Entscheidung einzulegen.`;
}

export function run(claim: Claim): Claim {
  const now = new Date().toISOString();
  const updatedClaim = structuredClone(claim);

  // T4-REQ-004: Preserve assigned processor from the UI
  const previousAssignedTo = claim.stage4?.assignedTo;

  // T4-REQ-003: Handle rejection if coverage decision is "nicht gedeckt"
  if (updatedClaim.stage2?.coverageDecision === "nicht gedeckt") {
    updatedClaim.stage4 = {
      settlementDecision: "Ablehnung",
      payoutAmount: 0,
      completedAt: now,
      rejectionLetter: generateRejectionLetter(updatedClaim),
    };

    // T4-REQ-004: Preserve assigned processor name if set
    if (previousAssignedTo) {
      updatedClaim.stage4.assignedTo = previousAssignedTo;
    }

    updatedClaim.trace.push({
      stage: 4,
      action: "reguliert",
      at: now,
      note: `Schaden abgelehnt.`,
    });
  } else {
    // T4-REQ-001 & T4-REQ-002: Handle payment cases
    updatedClaim.stage4 = {
      settlementDecision: "Zahlung",
      payoutAmount: updatedClaim.stage3?.assessedAmount ?? 0,
      completedAt: now,
    };

    // T4-REQ-004: Preserve assigned processor name if set
    if (previousAssignedTo) {
      updatedClaim.stage4.assignedTo = previousAssignedTo;
    }

    // T4-REQ-002: Document coverage reservation if decision was "unter Vorbehalt"
    if (updatedClaim.stage2?.coverageDecision === "unter Vorbehalt" && updatedClaim.stage2?.reasoning) {
      updatedClaim.stage4.coverageNote = updatedClaim.stage2.reasoning;
    }

    updatedClaim.trace.push({
      stage: 4,
      action: "reguliert",
      at: now,
      note: `Zahlung in Höhe von ${updatedClaim.stage4.payoutAmount} € freigegeben.`,
    });
  }

  return updatedClaim;
}
