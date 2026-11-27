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
  // T4-REQ-005: Prevent double processing of already regulated claims
  if (claim.stage4) {
    throw new Error(`Doppelverarbeitung: Akte ${claim.claimId} wurde bereits reguliert.`);
  }

  // T4-REQ-001: Freigabe eines Falles bis 10.000€
  // T4-REQ-002: Zahlung bei "unter Vorbehalt"
  // T4-REQ-003: Ablehnung eines nicht gedeckten Falles
  // T4-REQ-004: Zurückgabe bei vorläufiger Bewertung
  const stage2 = claim.stage2;
  const stage3 = claim.stage3;

  const coverageDecision = stage2?.coverageDecision;
  const isProvisional = stage3?.provisional;
  const assessedAmount = stage3?.assessedAmount;

  // Check conditions for settlement approval
  const isGedeckt = coverageDecision === "gedeckt";
  const isUnterVorbehalt = coverageDecision === "unter Vorbehalt";
  const isNichtGedeckt = coverageDecision === "nicht gedeckt";
  const isAssessmentComplete = !isProvisional;
  const hasAmount = assessedAmount && assessedAmount > 0;
  const withinLimit = assessedAmount ? assessedAmount <= 10000 : false;
  const hasRecipient = !!claim.stage1?.claimant?.name;

  const now = new Date().toISOString();

  // T4-REQ-004: Return to assessment if provisional
  if (isProvisional) {
    claim.error = {
      stage: 4,
      code: "RUECKGABE_BEWERTUNG",
      message: "Bewertung ist noch vorläufig, Vorgang wird an Schadenbewertung zurückgegeben.",
    };

    // Add trace entry
    claim.trace.push({
      stage: 4,
      at: now,
      action: "abgebrochen",
      note: `Rückgabe an Schadenbewertung: Bewertung ist noch vorläufig.`,
    });

    return claim;
  }

  // T4-REQ-001: Fully covered cases up to 10,000€
  const isReq001Approved = isGedeckt && isAssessmentComplete && hasAmount && withinLimit && hasRecipient;

  // T4-REQ-002: Cases under reservation (no limit)
  const isReq002Approved = isUnterVorbehalt && isAssessmentComplete && hasAmount && hasRecipient;

  // T4-REQ-003: Reject non-covered cases
  if (isNichtGedeckt) {
    const reasoning = stage2?.reasoning;

    if (!reasoning) {
      throw new Error(`Deckungsprüfung hat keine Begründung hinterlassen für ${claim.claimId}.`);
    }

    // T4-REQ-003: Create rejection letter with claim number, reasoning, and appeal notice
    const rejectionLetter = `Ihre Schadenmeldung ${claim.claimId} kann leider nicht gedeckt werden. Grund: ${reasoning}. Sie haben das Recht, innerhalb von mindestens einem Monat Widerspruch gegen diese Entscheidung einzulegen.`;

    claim.stage4 = {
      settlementDecision: "Ablehnung",
      rejectionLetter: rejectionLetter,
      completedAt: now,
    };

    // Add trace entry
    claim.trace.push({
      stage: 4,
      at: now,
      action: "reguliert",
      note: `Ablehnung: Nicht gedeckt.`,
    });

    // Update current stage
    claim.meta.currentStage = 4;

    return claim;
  }

  if (isReq001Approved || isReq002Approved) {
    // Approve settlement
    const recipient = claim.stage1?.claimant?.name || "Anspruchsteller";

    // T4-REQ-006: Document regress if hints mention transferred services
    const regress: string[] = [];
    if (stage2?.hints) {
      for (const hint of stage2.hints) {
        const lowerHint = hint.toLowerCase();
        if (lowerHint.includes("übertragen") && lowerHint.includes("mieter")) {
          if (!regress.includes("Mieter")) {
            regress.push("Mieter");
          }
        }
      }
    }

    claim.stage4 = {
      settlementDecision: "Zahlung",
      payoutAmount: assessedAmount,
      recipient: recipient,
      completedAt: now,
      ...(regress.length > 0 && { regress }),
    };

    // Add trace entry
    claim.trace.push({
      stage: 4,
      at: now,
      action: "reguliert",
      note: `Zahlung freigegeben für ${claim.stage1?.claimant?.name || "Anspruchsteller"}.`,
    });

    // Update current stage
    claim.meta.currentStage = 4;

    return claim;
  }

  throw new Error(`Stage 4 ist noch nicht implementiert (${claim.claimId}).`);
}
