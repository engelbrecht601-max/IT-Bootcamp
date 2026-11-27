import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Task 5: Oberfläche. Zeigt eine Schadenakte in jedem Zustand an, vom Mock-Server gespeist.
 * Das UI-Framework ist noch nicht entschieden; dieses Gerüst ist framework-neutral.
 *
 * Regeln: das UI liest Akten, es schreibt nie in einen Stage-Block.
 */
export function run(claim: Claim, rejectedClaims?: Claim[]): string {
  // T5-REQ-001: Listenansicht mit Schadennummer, Anspruchsteller und Status
  const isCompleted = claim.meta.currentStage === 4 && claim.stage4;
  const claimantName = (claim.stage1 as any)?.claimant?.name || "Unbekannt";
  const stageLabel = getStageLabel(claim.meta.currentStage);

  const statusSection = isCompleted
    ? `<div class="status completed">${stageLabel} · ✓ Abgeschlossen</div>`
    : `<div class="status">Stage: ${stageLabel}</div>`;

  // T5-REQ-002: Kritische Vorgangsstatus deutlich anzeigen
  let criticalStatus = "";
  const stage1 = claim.stage1 as any;
  const stage2 = claim.stage2 as any;
  const stage4 = claim.stage4 as any;

  if (stage2?.coverageDecision === "unter Vorbehalt") {
    criticalStatus = `<div class="critical-status reservation">Vorbehalt</div>`;
  } else if (stage2?.coverageDecision === "nicht gedeckt" || stage4?.settlementDecision === "Ablehnung") {
    criticalStatus = `<div class="critical-status rejection">Abgelehnt!</div>`;
  }

  // T5-REQ-003: Ablehnungsgründe deutlich anzeigen
  const damageType = stage1?.damageType || "";
  const rejectionReason = stage2?.reasoning || "";
  const isRejected = stage2?.coverageDecision === "nicht gedeckt" || stage4?.settlementDecision === "Ablehnung";

  let detailsSection = "";
  if (damageType) {
    detailsSection += `<div class="damage-type">${damageType}</div>`;
  }
  if (isRejected && rejectionReason) {
    // T5-REQ-003: Display rejection reason with font-size >= 20px and bold
    detailsSection += `<div class="rejection-reason" style="font-size: 24px; font-weight: bold; padding: 12px; background-color: #fff3cd; border-left: 4px solid #d39e00; margin: 12px 0;"><p style="margin: 0; color: #333;">${rejectionReason}</p></div>`;
  }

  // T5-REQ-006: Navigation zwischen abgelehnten Fällen
  let navigationSection = "";
  if (isRejected) {
    let buttonAttributes = `class="next-rejected-button" style="padding: 10px 20px; background-color: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;" id="next-rejected-btn"`;
    let nextClaimHtml = "";
    let isButtonActive = false;

    if (rejectedClaims && rejectedClaims.length > 0) {
      const currentIndex = rejectedClaims.findIndex((c) => c.claimId === claim.claimId);

      // If current claim is not in the list or is the last case, disable the button
      if (currentIndex === -1 || currentIndex === rejectedClaims.length - 1) {
        buttonAttributes += ` disabled`;
      } else if (currentIndex >= 0 && currentIndex < rejectedClaims.length - 1) {
        const nextClaim = rejectedClaims[currentIndex + 1];
        const nextStage4 = nextClaim.stage4 as any;
        const nextRejectionReason = nextClaim.stage2?.reasoning || "";

        buttonAttributes += ` data-next-claim="${nextClaim.claimId}"`;
        isButtonActive = true;

        // Generate hidden HTML for the next claim that will be shown on button click
        nextClaimHtml = `<div id="next-claim-content" style="display: none;">
          <div class="claim-id">${nextClaim.claimId}</div>
          <div class="claimant-name">${(nextClaim.stage1 as any)?.claimant?.name || "Unbekannt"}</div>
          ${nextClaim.meta.currentStage === 4 && nextStage4 ? `<div class="status completed">${getStageLabel(nextClaim.meta.currentStage)} · ✓ Abgeschlossen</div>` : `<div class="status">Stage: ${getStageLabel(nextClaim.meta.currentStage)}</div>`}
          <div class="critical-status rejection">Abgelehnt!</div>
          ${nextClaim.stage1?.damageType ? `<div class="damage-type">${nextClaim.stage1.damageType}</div>` : ""}
          ${nextRejectionReason ? `<div class="rejection-reason" style="font-size: 24px; font-weight: bold; padding: 12px; background-color: #fff3cd; border-left: 4px solid #d39e00; margin: 12px 0;"><p style="margin: 0; color: #333;">${nextRejectionReason}</p></div>` : ""}
        </div>`;
      }
    }

    navigationSection = `<div class="navigation" style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #ccc;"><button ${buttonAttributes}>Nächster abgelehnter Fall</button></div>
    ${nextClaimHtml}`;
  }

  // T5-REQ-004: Pfefferminzgrüner Hintergrund für die Oberfläche
  // T5-REQ-005: Logo der Pfefferminzia AG
  return `<main style="background-color: #98DF94; padding: 20px; min-height: 100vh;">
    <div class="logo" style="font-weight: bold; font-size: 24px; margin-bottom: 20px;">Pfefferminzia AG</div>
    <div class="claim-row" id="current-claim">
      <div class="claim-id">${claim.claimId}</div>
      <div class="claimant-name">${claimantName}</div>
      ${statusSection}
      ${criticalStatus}
      ${detailsSection}
      ${navigationSection}
    </div>
  </main>
  <script>
    document.addEventListener('DOMContentLoaded', function() {
      const nextBtn = document.getElementById('next-rejected-btn');
      if (nextBtn && !nextBtn.disabled) {
        nextBtn.addEventListener('click', function() {
          const currentClaim = document.getElementById('current-claim');
          const nextClaimContent = document.getElementById('next-claim-content');
          if (currentClaim && nextClaimContent) {
            currentClaim.innerHTML = nextClaimContent.innerHTML;
          }
        });
      }
    });
  </script>`;
}

function getStageLabel(stage: number): string {
  const labels: Record<number, string> = {
    1: "Aufnahme",
    2: "Deckungsprüfung",
    3: "Bewertung",
    4: "Regulierung"
  };
  return labels[stage] || `Stage ${stage}`;
}
