import type { Claim, Policy } from "./claim.js";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

export type { Claim } from "./claim.js";

/**
 * Stage 1: Schadenaufnahme.
 * Nimmt die Schadenmeldung auf und legt die Grunddaten des Vorgangs an.
 *
 * Regeln: schreibt nur in `claim.stage1`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Deckungsprüfung (Task 2).
 */
export function run(claim: Claim): Claim {
  // Load policy data once per call
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const vertragsbestandPath = join(__dirname, "../../../stammdaten/vertragsbestand.json");
  const vertragsbestandData = JSON.parse(readFileSync(vertragsbestandPath, "utf-8"));
  const policiesMap = new Map<string, Policy>(
    vertragsbestandData.map((p: Policy) => [p.policyNumber, p])
  );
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

  // T1-REQ-002: Check if report is late (more than 6 months after incident date)
  const incidentDateStr = normalizeDate(answers.incidentDate);
  const [incYear, incMonth, incDay] = incidentDateStr.split("-").map(Number);

  let deadlineMonth = incMonth + 6;
  let deadlineYear = incYear;
  if (deadlineMonth > 12) {
    deadlineYear++;
    deadlineMonth -= 12;
  }

  const daysInMonth = (year: number, month: number) => {
    return new Date(year, month, 0).getDate();
  };

  const deadlineDay = Math.min(incDay, daysInMonth(deadlineYear, deadlineMonth));

  // Calculate 23:59:59 in Europe/Berlin timezone
  const deadlineStr = `${deadlineYear}-${String(deadlineMonth).padStart(2, "0")}-${String(deadlineDay).padStart(2, "0")}T23:59:59Z`;
  const guessDate = new Date(deadlineStr);

  const formatter = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const berlinDisplay = formatter.formatToParts(guessDate);
  const berlinValues: Record<string, number> = {};
  berlinDisplay.forEach(({ type, value }) => {
    if (type !== "literal") berlinValues[type] = parseInt(value);
  });

  // Calculate the difference between what we guessed (UTC) and what we want (Berlin time)
  const targetBerlinTime = new Date(deadlineYear, deadlineMonth - 1, deadlineDay, 23, 59, 59);
  const berlinDateFromDisplay = new Date(
    berlinValues.year,
    berlinValues.month - 1,
    berlinValues.day,
    berlinValues.hour,
    berlinValues.minute,
    berlinValues.second
  );
  const diffMs = targetBerlinTime.getTime() - berlinDateFromDisplay.getTime();

  const deadlineDate = new Date(guessDate.getTime() + diffMs);
  const reportedAtDate = new Date(claim.report.receivedAt);
  const late = reportedAtDate > deadlineDate;

  // T1-REQ-003: Check if claimant is policyholder or property manager (potential self-damage)
  const normalizedPolicyNum = normalizePolicy(answers.policyNumber);
  const policy = policiesMap.get(normalizedPolicyNum);
  const claimantName = answers.claimantName?.trim() ?? "";
  let potentialSelfDamage = false;
  let selfDamageNote: string | undefined;

  if (policy) {
    const isPolicyHolder = claimantName === policy.policyHolder;
    const isPropertyManager = claimantName === policy.propertyManager;

    if (isPolicyHolder) {
      potentialSelfDamage = true;
      selfDamageNote = "Möglicher Eigenschaden: Der Versicherungsnehmer selbst ist Anspruchsteller.";
    } else if (isPropertyManager && policy.propertyManager) {
      potentialSelfDamage = true;
      selfDamageNote = "Möglicher Eigenschaden: Die Hausverwaltung des Versicherungsnehmers meldet.";
    }
  }

  // T1-REQ-004: Extract injury description for personal injury claims
  const extractInjury = (desc: string, type: string | undefined): string | undefined => {
    if (type !== "Personenschaden") {
      return undefined;
    }

    // Pattern 1: "X bricht sich ... Y" → "Y gebrochen"
    const breakMatch = desc.match(/bricht\s+sich\s+(?:den\s+)?(.+?)(?:\s+gegen|\s+auf|,|\.|$)/i);
    if (breakMatch) {
      const bodyPart = breakMatch[1].trim();
      return `${bodyPart} gebrochen`;
    }

    // Pattern 2: "... N Verletzten"
    const numberMatch = desc.match(/(\d+)\s+Verletzten/i);
    if (numberMatch) {
      return `${numberMatch[1]} Verletzungen`;
    }

    // Pattern 3: "erleidet ... X" - extract up to "beim", "durch", etc.
    const sufferMatch = desc.match(/erleidet\s+([A-Za-zäöüß]+(?:\s+[A-Za-zäöüß]+)?)(?:\s+beim|\s+durch|,|\.|$)/i);
    if (sufferMatch) {
      return sufferMatch[1].trim();
    }

    // Generic keywords
    const keywords: Record<string, string> = {
      brandwunden: "Brandwunden",
      verletzung: "Verletzung",
      bruch: "Bruch",
      prellungen: "Prellungen",
    };

    for (const [keyword, label] of Object.entries(keywords)) {
      if (desc.toLowerCase().includes(keyword)) {
        return label;
      }
    }

    return undefined;
  };

  // T1-REQ-005: Extract and normalize cost estimate and claimed amount if present
  const normalizeAmount = (input: string | undefined): number | undefined => {
    if (!input) return undefined;
    const match = input.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)\s*€/);
    if (match) {
      let numStr = match[1];
      numStr = numStr.replace(/\./g, "").replace(",", ".");
      return parseFloat(numStr);
    }
    return undefined;
  };

  const stage1 = {
    policyNumber: normalizedPolicyNum,
    incidentDate: normalizeDate(answers.incidentDate),
    description,
    claimant: {
      name: answers.claimantName,
    },
    damageType,
    injury: extractInjury(description, damageType),
    claimedAmount: normalizeAmount(answers.claimedAmount),
    costEstimate: normalizeAmount(answers.costEstimate),
    reportedAt: claim.report.receivedAt,
    completedAt: now,
    requiresClassification: !providedDamageType,
    late,
    potentialSelfDamage,
  };

  const trace = [
    ...claim.trace,
    {
      stage: 1 as const,
      at: now,
      action: "erfasst" as const,
      ...(selfDamageNote && { note: selfDamageNote }),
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
