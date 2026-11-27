import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

function escapeHtml(text: string): string {
  // T5-REQ-006: Escape special HTML characters to prevent breaking the page
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return text.replace(/[&<>"']/g, char => map[char]);
}

function formatDateToGermanFormat(dateString: string): string {
  // T5-REQ-002: Convert to German time (Europe/Berlin) before formatting
  const date = new Date(dateString);
  const berlinFormatter = new Intl.DateTimeFormat('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Europe/Berlin'
  });

  const parts = berlinFormatter.formatToParts(date);
  const day = parts.find(p => p.type === 'day')?.value || '01';
  const month = parts.find(p => p.type === 'month')?.value || '01';
  const year = parts.find(p => p.type === 'year')?.value || '0000';

  return `${day}.${month}.${year}`;
}

function getStageLabel(stageNumber: number): string {
  // T5-REQ-006: Show stage with descriptive label
  const labels: { [key: number]: string } = {
    1: 'Schadenaufnahme',
    2: 'Deckungsprüfung',
    3: 'Schadenbewertung',
    4: 'Regulierung'
  };
  return labels[stageNumber] || `Stage ${stageNumber}`;
}

function formatDateTimeToGerman(dateString: string): { date: string; time: string } {
  // T5-REQ-004: Convert to German time (Europe/Berlin) and format with time
  const date = new Date(dateString);
  const berlinFormatter = new Intl.DateTimeFormat('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Berlin'
  });

  const parts = berlinFormatter.formatToParts(date);
  const day = parts.find(p => p.type === 'day')?.value || '01';
  const month = parts.find(p => p.type === 'month')?.value || '01';
  const year = parts.find(p => p.type === 'year')?.value || '0000';
  const hour = parts.find(p => p.type === 'hour')?.value || '00';
  const minute = parts.find(p => p.type === 'minute')?.value || '00';

  return {
    date: `${day}.${month}.${year}`,
    time: `${hour}:${minute}`
  };
}

/**
 * Task 5: Oberfläche. Zeigt eine Schadenakte in jedem Zustand an, vom Mock-Server gespeist.
 * Das UI-Framework ist noch nicht entschieden; dieses Gerüst ist framework-neutral.
 *
 * Regeln: das UI liest Akten, es schreibt nie in einen Stage-Block.
 */
export function run(claim: Claim): string {
  // T5-REQ-001: Display claim list with claim number, claimant, damage type, stage, and status message
  // T5-REQ-007: Show "Abgeschlossen" for completed cases (currentStage === 4 and stage4 settlement decided)
  let statusMessage = `Standardworkflow fortsetzbar: Stage ${claim.meta.currentStage + 1}`;
  let rowStyle = '';
  let isCompleted = claim.meta.currentStage === 4 && claim.stage4?.settlementDecision;

  // Check if claim is rejected (coverage not approved)
  if (claim.error?.code === 'KEINE_DECKUNG' || claim.stage2?.coverageDecision === 'nicht gedeckt') {
    statusMessage = claim.error?.message || `abgelehnt: ${claim.stage2?.reasoning || 'Keine Deckung'}`;
    rowStyle = 'background-color: red; color: white;';
    isCompleted = false;
  }
  // Check if claim has an error (aborted)
  else if (claim.error) {
    statusMessage = `Abgebrochen: ${claim.error.message}`;
    rowStyle = 'background-color: yellow;';
    isCompleted = false;
  }
  // T5-REQ-007: Set status message for completed cases
  else if (isCompleted) {
    statusMessage = 'Abgeschlossen';
  }

  // T5-REQ-002: Format dates for detail view
  // T5-REQ-003: Highlight rejection reason in detail view
  // T5-REQ-006: Show rejection notice even without dates
  let detailHeaderStyle = '';
  let rejectionDisplay = '';

  if (claim.stage2?.coverageDecision === 'nicht gedeckt') {
    detailHeaderStyle = 'background-color: red; color: white; padding: 10px;';
    rejectionDisplay = `
      <div style="${detailHeaderStyle}">
        <strong>Ablehnung:</strong> ${escapeHtml(claim.stage2.reasoning || 'Keine Deckung')}
      </div>
    `;
  }

  let detailSection = '';
  // T5-REQ-006: Show detail section if there are dates, trace, or rejection
  if (claim.stage1?.incidentDate || claim.stage1?.reportedAt || (claim.trace && claim.trace.length > 0) || claim.stage2?.coverageDecision === 'nicht gedeckt') {
    const incidentDate = claim.stage1?.incidentDate ? formatDateToGermanFormat(claim.stage1.incidentDate) : 'N/A';
    const reportedDate = claim.stage1?.reportedAt ? formatDateToGermanFormat(claim.stage1.reportedAt) : 'N/A';

    // T5-REQ-004: Build trace/history section
    let traceHtml = '';
    if (claim.trace && claim.trace.length > 0) {
      const traceEntries = claim.trace.map(entry => {
        const { date, time } = formatDateTimeToGerman(entry.at);
        // T5-REQ-006: Replace empty note with "–" instead of showing nothing
        const note = entry.note ? escapeHtml(entry.note) : '–';
        return `<li>Stage ${entry.stage}, ${date} ${time}, ${escapeHtml(entry.action)}: ${note}</li>`;
      }).join('');
      traceHtml = `
      <h3>Bearbeitungshistorie</h3>
      <ul>
        ${traceEntries}
      </ul>
      `;
    }

    let datesHtml = '';
    if (claim.stage1?.incidentDate || claim.stage1?.reportedAt) {
      datesHtml = `
      <dl>
        <dt>Schadendatum</dt>
        <dd>${incidentDate}</dd>
        <dt>Meldedatum</dt>
        <dd>${reportedDate}</dd>
      </dl>
      `;
    }

    // T5-REQ-005: Show claim number and all processing steps in detail view
    detailSection = `
      <h2>Details</h2>
      <p><strong>Vorgangsnummer:</strong> ${escapeHtml(claim.claimId)}</p>
      ${rejectionDisplay}
      ${datesHtml}
      ${traceHtml}
    `;
  }

  // T5-REQ-005: Make detail view clickable from list row
  // T5-REQ-006: Show stage with label and escape all text
  const stageLabel = getStageLabel(claim.meta.currentStage);
  const html = `
    <html>
      <head>
        <title>Vorgangsliste</title>
        <style>
          tr.clickable { cursor: pointer; }
          tr.clickable:hover { opacity: 0.8; }
          #detail-section { display: none; }
          #detail-section.visible { display: block; }
        </style>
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
              <td>${escapeHtml(claim.claimId)}</td>
              <td>${escapeHtml(claim.stage1?.claimant?.name || 'N/A')}</td>
              <td>${escapeHtml(claim.stage1?.damageType || 'N/A')}</td>
              <td>${isCompleted ? 'Abgeschlossen' : `Stage ${claim.meta.currentStage}`}</td>
              <td>${escapeHtml(statusMessage)}</td>
              <td><button onclick="document.getElementById('detail-section').classList.toggle('visible')">Details</button> ${isCompleted ? 'Abgeschlossen' : `Stage ${claim.meta.currentStage}: ${escapeHtml(stageLabel)}`}</td>
            </tr>
          </tbody>
        </table>
        <div id="detail-section">
          ${detailSection}
        </div>
      </body>
    </html>
  `;

  return html;
}
