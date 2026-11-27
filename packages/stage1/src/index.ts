import { readFileSync } from "node:fs";
import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

interface Contract {
  policyNumber: string;
  policyHolder: string;
  propertyManager: string | null;
}

function loadContracts(): Contract[] {
  const path = "./stammdaten/vertragsbestand.json";
  const content = readFileSync(path, "utf-8");
  return JSON.parse(content);
}

function normalizeAndValidatePolicyNumber(input: string): string | null {
  // Normalize: remove spaces, convert to uppercase
  let normalized = input.trim().replace(/\s+/g, "").toUpperCase();
  // Handle missing hyphen: GH4711587 → GH-4711587
  if (normalized.startsWith("GH") && !normalized.startsWith("GH-")) {
    normalized = "GH-" + normalized.slice(2);
  }
  // Validate format: GH-NNNNNNN
  if (!/^GH-\d{7}$/.test(normalized)) {
    return null;
  }
  return normalized;
}

function parseDateString(input: string): Date | null {
  // T1-REQ-004: Meldungen mit mehrdeutigen oder unvollständigen Schadendaten ablehnen

  // Try ISO format first
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [year, month, day] = input.split("-").map(p => parseInt(p, 10));
    if (day > 0 && day <= 31 && month > 0 && month <= 12 && year > 1900) {
      // Create date and validate it's a real date (not 2026-02-31 or 2026-04-31, etc.)
      const date = new Date(Date.UTC(year, month - 1, day));
      // Check if the parsed date matches the input
      if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1 || date.getUTCFullYear() !== year) {
        return null;
      }
      return date;
    }
    return null;
  }

  // Try German format: d.m.yyyy or dd.mm.yyyy or d.m.yy (two-digit year)
  const parts = input.split(".");
  if (parts.length === 3) {
    // Validate that each part contains only digits
    if (!parts.every(p => /^\d+$/.test(p))) {
      return null;
    }
    const [day, month, year] = parts.map((p) => parseInt(p, 10));

    // Handle two-digit year (convert to four-digit)
    let fullYear = year;
    if (parts[2].length === 2) {
      if (year >= 0 && year <= 99) {
        // Interpret two-digit years as 20xx
        fullYear = 2000 + year;
      } else {
        return null;
      }
    } else if (parts[2].length === 4) {
      fullYear = year;
    } else {
      return null;
    }
    if (fullYear < 1900 || fullYear > 9999) {
      return null;
    }

    if (day > 0 && day <= 31 && month > 0 && month <= 12 && fullYear > 1900) {
      // Create date and validate it's a real date (not 31.2 or 31.4, etc.)
      const date = new Date(Date.UTC(fullYear, month - 1, day));
      // Check if the parsed date matches the input (e.g., 31.2 would become 3.3)
      if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1) {
        return null;
      }
      return date;
    }
  }

  return null;
}

function determineDamageType(
  answers: Record<string, string>,
): "Sachschaden" | "Personenschaden" | "Vermögensschaden" {
  if (answers.injury) return "Personenschaden";
  if (answers.damagedItem) return "Sachschaden";
  return "Vermögensschaden";
}

function isLateReport(incidentDate: Date, reportedAt: Date): boolean {
  // T1-REQ-001: Spätmeldung ist mehr als sechs Monate nach dem Schadentag.
  // Genau sechs Monate (selber Tag im sechsten Monat) ist noch rechtzeitig.
  // Calculate using calendar months, day-precise.
  const incidentYear = incidentDate.getUTCFullYear();
  const incidentMonth = incidentDate.getUTCMonth();
  const incidentDay = incidentDate.getUTCDate();

  const reportYear = reportedAt.getUTCFullYear();
  const reportMonth = reportedAt.getUTCMonth();
  const reportDay = reportedAt.getUTCDate();

  // Calculate month difference
  let monthDiff =
    (reportYear - incidentYear) * 12 + (reportMonth - incidentMonth);

  // "Mehr als sechs Monate" means: passed the same calendar day in the sixth month
  // E.g., incident on 15.03, report on 15.09 = exactly 6 months (on time)
  // E.g., incident on 15.03, report on 16.09 = more than 6 months (late)
  if (monthDiff > 6) {
    return true;
  }
  if (monthDiff === 6 && reportDay > incidentDay) {
    return true;
  }
  return false;
}

function isPossibleOwnDamage(
  claimantName: string,
  policyNumber: string,
  contracts: Contract[],
): boolean {
  // Only check the contract with the reported policy number
  const contract = contracts.find((c) => c.policyNumber === policyNumber);
  if (!contract) return false;

  const lowerClaimant = claimantName.toLowerCase();
  if (contract.policyHolder.toLowerCase() === lowerClaimant) return true;
  if (
    contract.propertyManager &&
    contract.propertyManager.toLowerCase() === lowerClaimant
  ) {
    return true;
  }
  return false;
}

function isCallbackNotPossible(contact: string | undefined): boolean {
  // T1-REQ-005: Markiere „Rückruf nicht möglich", wenn weder Telefon noch E-Mail vorhanden.
  // Returns true if contact info is missing or empty.
  return !contact || contact.trim() === "";
}

function parseAmount(input: string): number | null {
  // Extract number from strings like "2.340 €" or "2.340,00 € (Kostenvoranschlag Autohaus Brandt)"
  const match = input.match(/[\d.,]+/);
  if (!match) return null;

  let numStr = match[0];
  // Convert German format to standard: 2.340,00 → 2340.00, 2.340 → 2340
  if (numStr.includes(",")) {
    // German format: last comma is decimal separator
    numStr = numStr.replace(/\./g, "").replace(",", ".");
  } else if (numStr.includes(".")) {
    // If only one dot and 3 or fewer digits after, it's likely decimal
    const parts = numStr.split(".");
    if (parts.length === 2 && parts[1].length <= 2) {
      // Keep as is: already in X.XX format
    } else {
      // Multiple dots or more than 2 digits after: remove all dots (thousand separator)
      numStr = numStr.replace(/\./g, "");
    }
  }

  const num = parseFloat(numStr);
  return isNaN(num) ? null : num;
}

/**
 * Stage 1: Schadenaufnahme.
 * Nimmt die Schadenmeldung auf und legt die Grunddaten des Vorgangs an.
 *
 * Regeln: schreibt nur in `claim.stage1`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Deckungsprüfung (Task 2).
 */
export function run(claim: Claim): Claim {
  // T1-REQ-001: Verarbeitung der Schadenmeldung
  if (!claim.report || !claim.report.answers) {
    claim.error = {
      stage: 1,
      code: "MISSING_REPORT",
      message: "Meldung fehlt oder ist unvollständig.",
    };
    claim.trace.push({
      stage: 1,
      at: new Date().toISOString(),
      action: "abgebrochen",
      note: "Meldung fehlt oder ist unvollständig.",
    });
    return claim;
  }

  const answers = claim.report.answers;
  const reportedAt = new Date(claim.report.receivedAt);

  // Validate policy number
  const policyNumber = normalizeAndValidatePolicyNumber(
    answers.policyNumber || "",
  );
  if (!policyNumber) {
    claim.error = {
      stage: 1,
      code: "INVALID_POLICY_NUMBER",
      message: `Versicherungsscheinnummer ungültig: "${answers.policyNumber}".`,
    };
    claim.trace.push({
      stage: 1,
      at: new Date().toISOString(),
      action: "abgebrochen",
      note: "Versicherungsscheinnummer ungültig.",
    });
    return claim;
  }

  // Validate incident date
  const incidentDate = parseDateString(answers.incidentDate || "");
  if (!incidentDate) {
    claim.error = {
      stage: 1,
      code: "UNVOLLSTAENDIGE_MELDUNG",
      message: `Schadentag ungültig oder unvollständig: "${answers.incidentDate}".`,
    };
    claim.trace.push({
      stage: 1,
      at: new Date().toISOString(),
      action: "abgebrochen",
      note: "Schadentag ungültig oder unvollständig.",
    });
    return claim;
  }

  // Check if incident date is in the future
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (incidentDate > today) {
    claim.error = {
      stage: 1,
      code: "FUTURE_INCIDENT_DATE",
      message: "Schadentag kann nicht in der Zukunft liegen.",
    };
    claim.trace.push({
      stage: 1,
      at: new Date().toISOString(),
      action: "abgebrochen",
      note: "Schadentag liegt in der Zukunft.",
    });
    return claim;
  }

  // Check if incident date is after report date
  if (incidentDate > reportedAt) {
    claim.error = {
      stage: 1,
      code: "INCIDENT_AFTER_REPORT",
      message: "Schadentag kann nicht nach dem Meldungstag liegen.",
    };
    claim.trace.push({
      stage: 1,
      at: new Date().toISOString(),
      action: "abgebrochen",
      note: "Schadentag liegt nach dem Meldungstag.",
    });
    return claim;
  }

  // Load contracts for property management checks
  const contracts = loadContracts();

  // Determine damage type
  const damageType = determineDamageType(answers);

  // Format incident date as ISO string (YYYY-MM-DD)
  const incidentDateString = incidentDate.toISOString().split("T")[0];

  // Check for late report
  const lateReport = isLateReport(incidentDate, reportedAt);

  // Check for possible own damage
  const possibleOwnDamage = isPossibleOwnDamage(
    answers.claimantName || "",
    policyNumber,
    contracts,
  );

  // T1-REQ-005: Check if callback is not possible
  const callbackNotPossible = isCallbackNotPossible(answers.claimantContact);

  // Build trace notes
  const notesParts: string[] = [];
  if (lateReport) notesParts.push("Spätmeldung");
  if (possibleOwnDamage) notesParts.push("Eigenschaden");
  if (callbackNotPossible) notesParts.push("Rückruf nicht möglich");
  const traceNote = notesParts.length > 0 ? notesParts.join(", ") : undefined;

  // Create stage1 block
  const stage1: Record<string, unknown> = {
    completedAt: new Date().toISOString(),
    policyNumber,
    incidentDate: incidentDateString,
    reportedAt: claim.report.receivedAt,
    damageType,
    description: answers.description || "",
    claimant: {
      name: answers.claimantName || "",
    },
    isLateReport: lateReport,
    isPossibleOwnDamage: possibleOwnDamage,
    callbackNotPossible: callbackNotPossible,
  };

  // Add optional claimant contact
  if (answers.claimantContact) {
    (stage1.claimant as any).contact = answers.claimantContact;
  }

  // Add optional fields (parse amounts to numbers, skip if parsing fails)
  if (answers.claimedAmount) {
    const amount = parseAmount(answers.claimedAmount);
    if (amount !== null) {
      stage1.claimedAmount = amount;
    }
  }
  if (answers.costEstimate) {
    const amount = parseAmount(answers.costEstimate);
    if (amount !== null) {
      stage1.costEstimate = amount;
    }
  }
  if (damageType === "Sachschaden" && answers.damagedItem) {
    const damagedItemObj: Record<string, unknown> = {
      kind: answers.damagedItem.includes("Fahrzeug")
        ? "Fahrzeug"
        : answers.damagedItem.includes("Gebäudeteil")
          ? "Gebäudeteil"
          : "Einrichtungsgegenstand",
      label: answers.damagedItem,
    };
    // Try to extract age from text like "Auto, Baujahr 2021"
    const yearMatch = answers.damagedItem.match(/(?:Baujahr|age|age:|jahr\s+)(\d{4})/i);
    if (yearMatch) {
      const year = parseInt(yearMatch[1], 10);
      const currentYear = new Date().getFullYear();
      damagedItemObj.ageYears = currentYear - year;
    }
    stage1.damagedItem = damagedItemObj;
  }
  if (damageType === "Personenschaden" && answers.injury) {
    stage1.injury = answers.injury;
  }
  // T1-REQ-002: Beschädigte Gegenstände neben Personenschäden erfassen
  if (damageType === "Personenschaden" && answers.damagedItems) {
    const items = answers.damagedItems.split(",").map((item) => ({
      item: item.trim(),
    }));
    stage1.damagedItems = items;
  }
  if (damageType === "Personenschaden" && answers.lossOfEarnings) {
    stage1.lossOfEarnings = {
      amount: answers.lossOfEarnings,
      proofProvided: false,
    };
  }

  // Update claim
  claim.stage1 = stage1 as Claim["stage1"];
  claim.meta.currentStage = 2;
  claim.trace.push({
    stage: 1,
    at: new Date().toISOString(),
    action: "erfasst",
    note: traceNote,
  });

  return claim;
}
