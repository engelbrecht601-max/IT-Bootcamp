import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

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

  const requiredFields = ["policyNumber", "claimantName", "incidentDate", "description"];

  // Prüfe ob alle Pflichtangaben vorhanden und nicht nur Leerzeichen sind
  const isValidValue = (value: unknown): boolean => {
    if (!value) return false;
    if (typeof value === "string") {
      return value.trim().length > 0;
    }
    return true;
  };

  const missingField = requiredFields.find(field => !isValidValue(answers[field]));

  const now = new Date().toISOString();

  if (missingField) {
    // Fehler: Pflichtangabe fehlt
    return {
      ...claim,
      error: {
        stage: 1,
        code: "MISSING_REQUIRED_FIELD",
        message: `Pflichtangabe fehlt: ${missingField}`,
      },
      trace: [
        ...claim.trace,
        {
          stage: 1,
          at: now,
          action: "abgebrochen",
        },
      ],
    };
  }

  // Leite damageType ab: Bei injury-Details → Personenschaden, sonst Sachschaden
  const damageType = answers.damageType || (isValidValue(answers.injury) ? "Personenschaden" : "Sachschaden");
  if (damageType === "Personenschaden" && !isValidValue(answers.injury)) {
    return {
      ...claim,
      error: {
        stage: 1,
        code: "MISSING_INJURY_DETAILS",
        message: "Bei Personenschaden ist die Art der Verletzung erforderlich.",
      },
      stage1: {
        isComplete: false,
      },
      trace: [
        ...claim.trace,
        {
          stage: 1,
          at: now,
          action: "abgebrochen",
        },
      ],
    };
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

  const parseDate = (input: string): string => {
    // Erkenne ISO-Format (YYYY-MM-DD) und deutsches Format (DD.MM.YYYY)
    const isoPattern = /^(\d{4})-(\d{2})-(\d{2})$/;
    const germanPattern = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

    const isoMatch = input.match(isoPattern);
    if (isoMatch) {
      return input; // Bereits ISO-Format
    }

    const germanMatch = input.match(germanPattern);
    if (germanMatch) {
      const day = germanMatch[1];
      const month = germanMatch[2];
      const year = germanMatch[3];
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }

    // Fallback: Versuche deutsches Format ohne Pads
    const [day, month, year] = input.split(".");
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  };

  const parseAmount = (input: string): number => {
    // Format: "2.340 €" oder "8.900 € (Angebot Schreinerei)" → 8900.0
    const match = input.match(/[\d.,]+/);
    if (!match) return 0;
    return parseFloat(match[0].replace(/\./g, "").replace(",", "."));
  };

  const getDamagedItemKind = (description: string): string => {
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

  // Bestimme isComplete: true wenn alle Pflichtangaben + Schadensart-Details vorhanden
  const isComplete =
    isValidValue(answers.policyNumber) &&
    isValidValue(answers.claimantName) &&
    isValidValue(answers.incidentDate) &&
    isValidValue(answers.description) &&
    (damageType === "Sachschaden" || (damageType === "Personenschaden" && isValidValue(answers.injury)));

  return {
    ...claim,
    stage1: {
      completedAt: now,
      policyNumber: normalizePolicyNumber(answers.policyNumber),
      incidentDate: parseDate(answers.incidentDate),
      reportedAt: claim.report?.receivedAt,
      damageType,
      description: answers.description,
      claimant: {
        name: answers.claimantName,
        ...(answers.claimantContact && { contact: answers.claimantContact }),
      },
      ...(claimedAmount !== undefined && { claimedAmount }),
      ...(costEstimate !== undefined && { costEstimate }),
      ...(damagedItem && { damagedItem }),
      ...(answers.injury && { injury: answers.injury }),
      isComplete,
    },
    trace: [
      ...claim.trace,
      {
        stage: 1,
        at: now,
        action: "erfasst",
      },
    ],
    meta: {
      ...claim.meta,
      currentStage: 2,
    },
  };
}
