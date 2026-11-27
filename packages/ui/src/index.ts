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

  return `<div class="claim-row">
    <div class="claim-id">${claim.claimId}</div>
    <div class="claimant-name">${claimantName}</div>
    ${statusSection}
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
