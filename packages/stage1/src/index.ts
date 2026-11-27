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

  const requiredFields = ["policyNumber", "claimantName", "incidentDate", "description", "damageType"];
  const missingField = requiredFields.find(field => !answers[field]);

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

  // Hilfsfunktionen für die Transformation
  const normalizePolicyNumber = (input: string): string => {
    return input.replace(/\s+/g, "-").toUpperCase();
  };

  const parseDate = (input: string): string => {
    // Format: "1.11.2026" → "2026-11-01"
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
    if (lower.includes("auto") || lower.includes("fahrzeug") || lower.includes("auto,")) {
      return "Fahrzeug";
    } else if (lower.includes("haus") || lower.includes("gebäude") || lower.includes("dach")) {
      return "Gebäude";
    } else if (lower.includes("möbel") || lower.includes("küche") || lower.includes("parkett")) {
      return "Möbel";
    } else if (lower.includes("personen") || lower.includes("körper")) {
      return "Person";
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

  return {
    ...claim,
    stage1: {
      completedAt: now,
      policyNumber: normalizePolicyNumber(answers.policyNumber),
      incidentDate: parseDate(answers.incidentDate),
      reportedAt: claim.report?.receivedAt,
      damageType: answers.damageType,
      description: answers.description,
      claimant: {
        name: answers.claimantName,
        ...(answers.claimantContact && { contact: answers.claimantContact }),
      },
      ...(claimedAmount !== undefined && { claimedAmount }),
      ...(costEstimate !== undefined && { costEstimate }),
      ...(damagedItem && { damagedItem }),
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
