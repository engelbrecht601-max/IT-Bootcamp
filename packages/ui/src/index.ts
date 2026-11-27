import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Task 5: Oberfläche. Zeigt eine Schadenakte in jedem Zustand an, vom Mock-Server gespeist.
 * Das UI-Framework ist noch nicht entschieden; dieses Gerüst ist framework-neutral.
 *
 * Regeln: das UI liest Akten, es schreibt nie in einen Stage-Block.
 */
export function run(claim: Claim): string {
  // T5-REQ-001: Display claim list with claim number, claimant, damage type, stage, and status message
  let statusMessage = `Standardworkflow fortsetzbar: Stage ${claim.meta.currentStage + 1}`;
  let rowStyle = '';

  // Check if claim is rejected (coverage not approved)
  if (claim.error?.code === 'KEINE_DECKUNG' || claim.stage2?.coverageDecision === 'nicht gedeckt') {
    statusMessage = claim.error?.message || `Abgelehnt: ${claim.stage2?.reasoning || 'Keine Deckung'}`;
    rowStyle = 'background-color: red; color: white;';
  }
  // Check if claim has an error (aborted)
  else if (claim.error) {
    statusMessage = `Abgebrochen: ${claim.error.message}`;
    rowStyle = 'background-color: yellow;';
  }

  const html = `
    <html>
      <head>
        <title>Vorgangsliste</title>
      </head>
      <body>
        <h1>Vorgangsliste</h1>
        <table>
          <thead>
            <tr>
              <th>Schadennummer</th>
              <th>Anspruchsteller</th>
              <th>Schadensart</th>
              <th>Stage</th>
              <th>Statusmeldung</th>
            </tr>
          </thead>
          <tbody>
            <tr style="${rowStyle}">
              <td>${claim.claimId}</td>
              <td>${claim.stage1?.claimant?.name || 'N/A'}</td>
              <td>${claim.stage1?.damageType || 'N/A'}</td>
              <td>${claim.meta.currentStage}</td>
              <td>${statusMessage}</td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  `;

  return html;
}
