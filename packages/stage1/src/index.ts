import type { Claim } from "./claim.js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

export type { Claim } from "./claim.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Stammdaten laden
const contractData = JSON.parse(
  readFileSync(join(__dirname, "../../../stammdaten/vertragsbestand.json"), "utf-8")
);
type ContractRecord = {
  policyNumber: string;
  policyHolder: string;
  propertyManager: string | null;
};
const contracts = new Map<string, ContractRecord>(
  contractData.map((c: ContractRecord) => [c.policyNumber, c])
);

/**
 * Stage 1: Schadenaufnahme.
 * Nimmt die Schadenmeldung auf und legt die Grunddaten des Vorgangs an.
 *
 * Regeln: schreibt nur in `claim.stage1`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Deckungsprüfung (Task 2).
 */
export function run(claim: Claim): Claim {
  // T1-REQ-001: Prüfe Pflichtangaben und lege den Vorgang an
  const answers = claim.report?.answers ?? {};
  const now = new Date().toISOString();

  // T1-REQ-001 (Kriterium 5): Leere Strings, reine Leerzeichen, null und undefined gelten als fehlend
  const isValidValue = (value: unknown): value is string =>
    typeof value === "string" && value.trim().length > 0;

  // T1-REQ-001 (Kriterien 3, 4, 7, 8): Abbruch ohne stage1-Block, genau ein Trace-Eintrag "abgebrochen"
  const abort = (code: string, message: string): Claim => ({
    ...claim,
    error: { stage: 1, code, message },
    trace: [...claim.trace, { stage: 1, at: now, action: "abgebrochen" }],
  });

  // T1-REQ-001 (Kriterien 6, 7): Schadentag lesen: "1.11.2026", "01.11.26" oder "2026-11-01"; sonst undefined
  const parseDate = (input: string): string | undefined => {
    const text = input.trim();
    let year: number;
    let month: number;
    let day: number;
    const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const german = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})$/);
    if (iso) {
      [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    } else if (german) {
      [day, month] = [Number(german[1]), Number(german[2])];
      year = german[3].length === 2 ? 2000 + Number(german[3]) : Number(german[3]);
    } else {
      return undefined;
    }
    // Tage, die es im Kalender nicht gibt (31.02.), gelten als nicht lesbar
    const check = new Date(Date.UTC(year, month - 1, day));
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
      return undefined;
    }
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  // T1-REQ-001 (Kriterium 4): übrige Pflichtangaben, in der Reihenfolge des Interviews
  const requiredFields: Array<[string, string]> = [
    ["policyNumber", "Versicherungsscheinnummer"],
    ["incidentDate", "Schadentag"],
    ["description", "Hergang"],
    ["claimantName", "Name des Anspruchstellers"],
  ];
  const missingField = requiredFields.find(([field]) => !isValidValue(answers[field]));
  if (missingField) {
    return abort("UNVOLLSTAENDIGE_MELDUNG", `Pflichtangabe fehlt: ${missingField[1]}`);
  }

  // T1-REQ-001 (Kriterien 2, 3): Schadensart. Verletzung hat Vorrang (Personenschaden), sonst Sachschaden.
  const stated = answers.damageType?.trim();
  let damageType: "Personenschaden" | "Sachschaden" | "Vermögensschaden" | undefined;
  if (isValidValue(answers.injury)) {
    damageType = "Personenschaden";
  } else if (stated === "Personenschaden" || stated === "Sachschaden" || stated === "Vermögensschaden") {
    damageType = stated;
  } else if (isValidValue(answers.damagedItem)) {
    damageType = "Sachschaden";
  }
  if (!damageType) {
    return abort("UNVOLLSTAENDIGE_MELDUNG", "Pflichtangabe fehlt: Schadensart");
  }

  // T1-REQ-001 (Kriterium 7): "gestern" o. Ä.: Tag nicht sicher lesbar, gilt als fehlend
  const incidentDate = parseDate(answers.incidentDate);
  if (!incidentDate) {
    return abort("UNVOLLSTAENDIGE_MELDUNG", "Pflichtangabe fehlt: Schadentag (nicht lesbar)");
  }
  // T1-REQ-001 (Kriterium 8): lesbarer Tag nach dem Tag der Meldung
  const receivedDay = claim.report?.receivedAt?.slice(0, 10);
  if (receivedDay && incidentDate > receivedDay) {
    return abort("UNGUELTIGER_SCHADENTAG", "Der Schadentag liegt nach dem Tag der Meldung.");
  }

  // Hilfsfunktionen für die Transformation
  const normalizePolicyNumber = (input: string): string => {
    // Remove whitespace, uppercase, then insert hyphen between letters and digits
    const cleaned = input.replace(/\s+/g, "").toUpperCase();
    const match = cleaned.match(/^([A-Z]+)(\d+)$/);
    if (match) {
      return `${match[1]}-${match[2]}`;
    }
    return cleaned;
  };

  const parseAmount = (input: string): number => {
    // Format: "2.340 €" oder "8.900 € (Angebot Schreinerei)" → 8900.0
    const match = input.match(/[\d.,]+/);
    if (!match) return 0;
    return parseFloat(match[0].replace(/\./g, "").replace(",", "."));
  };

  const getDamagedItemKind = (description: string): "Fahrzeug" | "Einrichtungsgegenstand" | "Gebäudeteil" | "Sonstiges" => {
    const lower = description.toLowerCase();
    if (lower.includes("auto") || lower.includes("fahrzeug")) {
      return "Fahrzeug";
    } else if (lower.includes("haus") || lower.includes("gebäude") || lower.includes("dach")) {
      return "Gebäudeteil";
    } else if (lower.includes("möbel") || lower.includes("küche") || lower.includes("parkett") || lower.includes("einrichtung")) {
      return "Einrichtungsgegenstand";
    }
    return "Sonstiges";
  };

  const getItemAge = (input: string): number | undefined => {
    const match = input.match(/(\d{4})/);
    if (match) {
      const yearBuilt = parseInt(match[1], 10);
      return new Date().getFullYear() - yearBuilt;
    }
    return undefined;
  };

  // T1-REQ-003: Prüfe auf möglichen Eigenschaden (Hausverwaltung meldet statt VN)
  const checkPropertyManagerClaim = (policyNumber: string, claimantName: string): string | undefined => {
    const contract = contracts.get(policyNumber);
    if (contract?.propertyManager && claimantName === contract.propertyManager) {
      return "Möglicher Eigenschaden: Die Hausverwaltung des Versicherungsnehmers meldet.";
    }
    return undefined;
  };

  // T1-REQ-004: Rückweg erfassen
  const checkNoContact = (): string | undefined => {
    if (!isValidValue(answers.claimantContact)) {
      return "Rückruf nicht möglich";
    }
    return undefined;
  };

  // T1-REQ-002: Verspätete Meldung markieren
  const calculateIsOverdue = (incidentDateStr: string, receivedAtUTC: string): boolean => {
    // Parse incident date (ISO format: YYYY-MM-DD)
    const [incYear, incMonth, incDay] = incidentDateStr.split('-').map(Number);

    // Calculate deadline: 6 months after incident date
    let deadlineYear = incYear;
    let deadlineMonth = incMonth + 6;
    let deadlineDay = incDay;

    if (deadlineMonth > 12) {
      deadlineYear += Math.floor((deadlineMonth - 1) / 12);
      deadlineMonth = ((deadlineMonth - 1) % 12) + 1;
    }

    // Handle month-end cases: if month has fewer days, use last day of month
    const daysInMonth = new Date(deadlineYear, deadlineMonth, 0).getDate();
    if (deadlineDay > daysInMonth) {
      deadlineDay = daysInMonth;
    }

    // Convert UTC received time to German time (Europe/Berlin)
    const receivedDate = new Date(receivedAtUTC);
    const formatter = new Intl.DateTimeFormat('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'Europe/Berlin',
    });

    const parts = formatter.formatToParts(receivedDate);
    const germanYear = Number(parts.find(p => p.type === 'year')?.value);
    const germanMonth = Number(parts.find(p => p.type === 'month')?.value);
    const germanDay = Number(parts.find(p => p.type === 'day')?.value);

    // Compare: if reported date > deadline, it's overdue
    if (germanYear > deadlineYear) return true;
    if (germanYear === deadlineYear && germanMonth > deadlineMonth) return true;
    if (germanYear === deadlineYear && germanMonth === deadlineMonth && germanDay > deadlineDay) return true;

    return false;
  };

  // Baue stage1 Block
  const claimedAmount = answers.claimedAmount ? parseAmount(answers.claimedAmount) : undefined;
  const costEstimate = answers.costEstimate ? parseAmount(answers.costEstimate) : undefined;

  const damagedItem = answers.damagedItem
    ? {
        kind: getDamagedItemKind(answers.damagedItem),
        ageYears: getItemAge(answers.damagedItem),
        label: answers.damagedItem.split(",")[0].trim(),
      }
    : undefined;

  const reportedAt = claim.report?.receivedAt ?? now;
  const isOverdue = calculateIsOverdue(incidentDate, reportedAt);
  const normalizedPolicyNumber = normalizePolicyNumber(answers.policyNumber);

  // T1-REQ-003: Prüfe auf möglichen Eigenschaden
  const propertyManagerNote = checkPropertyManagerClaim(normalizedPolicyNumber, answers.claimantName);
  // T1-REQ-004: Prüfe auf fehlenden Rückweg
  const noContactNote = checkNoContact();

  // Kombiniere Notes, falls beide vorhanden
  let traceNote: string | undefined;
  if (propertyManagerNote && noContactNote) {
    traceNote = `${propertyManagerNote} ${noContactNote}`;
  } else {
    traceNote = propertyManagerNote || noContactNote;
  }

  return {
    ...claim,
    stage1: {
      completedAt: now,
      policyNumber: normalizedPolicyNumber,
      incidentDate,
      reportedAt,
      damageType,
      description: answers.description,
      claimant: {
        name: answers.claimantName,
        ...(isValidValue(answers.claimantContact) && { contact: answers.claimantContact }),
      },
      ...(claimedAmount !== undefined && { claimedAmount }),
      ...(costEstimate !== undefined && { costEstimate }),
      ...(damagedItem && { damagedItem }),
      ...(answers.injury && { injury: answers.injury }),
      // T1-REQ-001 (Kriterium 1): Pflichtangaben und Schadensart sind bis hierher geprüft
      isComplete: true,
      // T1-REQ-002: Verspätete Meldung markieren
      isOverdue,
    },
    trace: [
      ...claim.trace,
      {
        stage: 1,
        at: now,
        action: "erfasst",
        ...(traceNote && { note: traceNote }),
      },
    ],
    meta: {
      ...claim.meta,
      currentStage: 2,
    },
  };
}
