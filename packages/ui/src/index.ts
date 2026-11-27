import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

function formatDateToGermanFormat(dateString: string): string {
  // Handle ISO date format (YYYY-MM-DD) or ISO timestamp format (YYYY-MM-DDTHH:MM:SSZ)
  const date = new Date(dateString);
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}.${month}.${year}`;
}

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

  // T5-REQ-002: Format dates for detail view
  let detailSection = '';
  if (claim.stage1?.incidentDate || claim.stage1?.reportedAt) {
    const incidentDate = claim.stage1?.incidentDate ? formatDateToGermanFormat(claim.stage1.incidentDate) : 'N/A';
    const reportedDate = claim.stage1?.reportedAt ? formatDateToGermanFormat(claim.stage1.reportedAt) : 'N/A';
    detailSection = `
      <h2>Details</h2>
      <dl>
        <dt>Schadendatum</dt>
        <dd>${incidentDate}</dd>
        <dt>Meldedatum</dt>
        <dd>${reportedDate}</dd>
      </dl>
    `;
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
        ${detailSection}
      </body>
    </html>
  `;

  return html;
}
