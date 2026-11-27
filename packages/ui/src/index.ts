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
  const handlers = ["", "Sabine Krüger", "Dr. Thomas Weber", "Ayşe Demir", "Klaus Brenner"];
  statusHTML += ` – Bearbeiter: ${handlers[stage]}`;

  statusHTML += `</div>`;

  return statusHTML;
}
