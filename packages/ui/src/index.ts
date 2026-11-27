import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Task 5: Oberfläche. Zeigt eine Schadenakte in jedem Zustand an, vom Mock-Server gespeist.
 * Das UI-Framework ist noch nicht entschieden; dieses Gerüst ist framework-neutral.
 *
 * Regeln: das UI liest Akten, es schreibt nie in einen Stage-Block.
 */
export function run(claim: Claim): string {
  // T5-REQ-001: Listenansicht mit Schadennummer, Anspruchsteller und Status
  const isCompleted = claim.meta.currentStage === 4 && claim.stage4;
  const claimantName = (claim.stage1 as any)?.claimant?.name || "Unbekannt";
  const stageLabel = getStageLabel(claim.meta.currentStage);

  const statusSection = isCompleted
    ? `<div class="status completed">✓ Abgeschlossen</div>`
    : `<div class="status">Stage: ${stageLabel}</div>`;

  // T5-REQ-002: Kritische Vorgangsstatus deutlich anzeigen
  let criticalStatus = "";
  const stage2 = claim.stage2 as any;
  const stage4 = claim.stage4 as any;

  if (stage2?.coverageDecision === "unter Vorbehalt") {
    criticalStatus = `<div class="critical-status reservation">Vorbehalt</div>`;
  } else if (stage2?.coverageDecision === "nicht gedeckt" || stage4?.settlementDecision === "Ablehnung") {
    criticalStatus = `<div class="critical-status rejection">Abgelehnt!</div>`;
  }

  return `<div class="claim-row">
    <div class="claim-id">${claim.claimId}</div>
    <div class="claimant-name">${claimantName}</div>
    ${statusSection}
    ${criticalStatus}
  </div>`;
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
