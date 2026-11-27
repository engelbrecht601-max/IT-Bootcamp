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

  const inferDamageType = (description: string): string | undefined => {
    const lower = description.toLowerCase();

    // Check for Personenschaden (personal injury)
    if (
      lower.includes("verletzung") ||
      lower.includes("personenschaden") ||
      lower.includes("todesfall") ||
      lower.includes("unfall") ||
      lower.includes("stürz") ||
      lower.includes("verletzt") ||
      lower.includes("verunfällt") ||
      lower.includes("prellungen") ||
      lower.includes("blutvergiftung") ||
      lower.includes("amputation") ||
      lower.includes("verbrühung") ||
      lower.includes("vergiftung") ||
      lower.includes("treppenhaus") ||
      lower.includes("bricht") ||
      lower.includes("bruch")
    ) {
      return "Personenschaden";
    }

    // Check for Vermögensschaden (financial/business damage)
    if (
      lower.includes("vermögensschaden") ||
      lower.includes("mietausfälle") ||
      lower.includes("mietausfällen") ||
      lower.includes("mietausfallversicherung") ||
      lower.includes("einnahmeausfälle") ||
      lower.includes("betriebsunterbrechung") ||
      lower.includes("verdienstausfälle") ||
      lower.includes("verdienstausfällen") ||
      lower.includes("mietausfall") ||
      lower.includes("klagt über") ||
      lower.includes("entgangene")
    ) {
      return "Vermögensschaden";
    }

    // Check for Sachschaden (property damage)
    if (
      lower.includes("sachschaden") ||
      lower.includes("dach") ||
      lower.includes("auto") ||
      lower.includes("wagen") ||
      lower.includes("fahrzeug") ||
      lower.includes("möbel") ||
      lower.includes("gebäude") ||
      lower.includes("wasser") ||
      lower.includes("brand") ||
      lower.includes("feuer") ||
      lower.includes("sturm") ||
      lower.includes("hagel") ||
      lower.includes("beschädigung") ||
      lower.includes("beule") ||
      lower.includes("kratzer") ||
      lower.includes("leck")
    ) {
      return "Sachschaden";
    }

    // No clear indicators: return undefined instead of guessing
    return undefined;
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

  const providedDamageType = answers.damageType?.trim() ?? "";
  const inferredType = inferDamageType(description);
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
