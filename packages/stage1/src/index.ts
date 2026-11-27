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
  // T1-REQ-001: Erfasse die fünf wesentlichen Daten und normalisiere sie

  if (!claim.report?.answers) {
    throw new Error(`No report data found (${claim.claimId}).`);
  }

  const answers = claim.report.answers;
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const normalizePolicy = (input: string): string => {
    // Remove spaces and hyphens, then format as GH-NNNNNNN
    const cleaned = input.replace(/[-\s]+/g, "").toUpperCase();
    if (cleaned.startsWith("GH")) {
      return `GH-${cleaned.slice(2)}`;
    }
    return cleaned;
  };

  const normalizeDate = (input: string): string => {
    const [day, month, year] = input.split(".");
    const d = String(day).padStart(2, "0");
    const m = String(month).padStart(2, "0");
    return `${year}-${m}-${d}`;
  };

  const inferDamageType = (description: string): string | null => {
    const lower = description.toLowerCase();
    if (
      lower.includes("verletzung") ||
      lower.includes("personenschaden") ||
      lower.includes("todesfall")
    ) {
      return "Personenschaden";
    }
    return null;
  };

  // Validation: Description must exist and not be empty
  const description = answers.description?.trim() ?? "";
  if (!description) {
    const trace = [
      ...claim.trace,
      {
        stage: 1 as const,
        at: now,
        action: "abgebrochen" as const,
      },
    ];
    return {
      ...claim,
      trace,
      error: {
        stage: 1,
        code: "INCOMPLETE_REPORT",
        message: "Beschreibung erforderlich",
      },
    };
  }

  // Validation: Damage type must be provided or inferable
  const providedDamageType = answers.damageType?.trim() ?? "";
  const inferredType = inferDamageType(description);

  if (!providedDamageType && !inferredType) {
    const trace = [
      ...claim.trace,
      {
        stage: 1 as const,
        at: now,
        action: "abgebrochen" as const,
      },
    ];
    return {
      ...claim,
      trace,
      error: {
        stage: 1,
        code: "INCOMPLETE_REPORT",
        message: "Schadensart kann nicht bestimmt werden",
      },
    };
  }

  const damageType = providedDamageType || inferredType;

  const stage1 = {
    policyNumber: normalizePolicy(answers.policyNumber),
    incidentDate: normalizeDate(answers.incidentDate),
    description,
    claimant: {
      name: answers.claimantName,
    },
    damageType,
    reportedAt: claim.report.receivedAt,
    completedAt: now,
    requiresClassification: !providedDamageType,
  };

  const trace = [
    ...claim.trace,
    {
      stage: 1 as const,
      at: now,
      action: "erfasst" as const,
    },
  ];

  return {
    ...claim,
    stage1,
    trace,
    meta: {
      ...claim.meta,
      currentStage: 2 as const,
    },
  };
}
