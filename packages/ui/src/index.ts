import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Task 5: Oberfläche. Zeigt eine Schadenakte in jedem Zustand an, vom Mock-Server gespeist.
 * Das UI-Framework ist noch nicht entschieden; dieses Gerüst ist framework-neutral.
 *
 * Regeln: das UI liest Akten, es schreibt nie in einen Stage-Block.
 */
export function run(claim: Claim): string {
  // T5-REQ-001: Aktuelle Stage und Status oben prominent zeigen
  const stage = claim.meta.currentStage;
  const stage4 = claim.stage4 as any;
  const stage2 = claim.stage2 as any;

  const stageNames = ["", "Schadenaufnahme", "Deckungsprüfung", "Schadenbewertung", "Regulierung"];

  let statusHTML = `<div class="status" style="font-size: 24px; font-weight: bold; margin-bottom: 20px;">`;
  statusHTML += `Stage ${stage}: ${stageNames[stage]}`;

  if (stage4?.settlementDecision === "Zahlung") {
    const amount = new Intl.NumberFormat("de-DE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(stage4.payoutAmount);
    statusHTML = `<div class="status" style="font-size: 24px; font-weight: bold; margin-bottom: 20px;">Stage ${stage}: Zahlung durchgeführt, ${amount} €`;
  } else if (stage4?.settlementDecision === "Ablehnung") {
    // T5-REQ-003: Ablehnung in der Vorgangsübersicht anzeigen
    statusHTML = `<div class="status" style="font-size: 24px; font-weight: bold; margin-bottom: 20px;">Stage ${stage}: <span style="color: red;">Abgelehnt`;
    if (stage2?.coverageDecision === "nicht gedeckt") {
      statusHTML += ` – Keine Deckung`;
    }
    statusHTML += `</span>`;
  }

  // T5-REQ-002: Grenzfall verdeutlichen (unter Vorbehalt)
  if (stage2?.coverageDecision === "unter Vorbehalt" && stage4?.settlementDecision !== "Ablehnung") {
    statusHTML += ` – unter Vorbehalt`;
  }

  // T5-REQ-005: Bearbeiterin in der Statuszeile anzeigen
  const stage1 = claim.stage1 as any;
  const stage3 = claim.stage3 as any;
  const assignedTo =
    stage === 1 ? stage1?.assignedTo :
    stage === 2 ? stage2?.assignedTo :
    stage === 3 ? stage3?.assignedTo :
    stage === 4 ? stage4?.assignedTo :
    undefined;
  if (assignedTo) {
    statusHTML += ` – Bearbeiter: ${assignedTo}`;
  }

  statusHTML += `</div>`;

  // T5-REQ-006: Ablehnung in der Detailansicht deutlich anzeigen
  let warningHTML = "";
  if (stage4?.settlementDecision === "Ablehnung") {
    warningHTML = `<div style="background-color: #ffcccc; border: 2px solid red; padding: 15px; margin: 20px 0; font-weight: bold; color: #990000; font-size: 18px; border-radius: 4px;">⚠️ WARNUNG: Dieser Vorgang wurde abgelehnt</div>`;
  }

  return statusHTML + warningHTML;
}
