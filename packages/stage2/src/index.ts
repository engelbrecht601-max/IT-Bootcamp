import type { Claim, Stage2Block } from "./claim.js";
import { readFileSync } from "fs";
import { join, resolve } from "path";
import { fileURLToPath } from "url";

export type { Claim } from "./claim.js";

interface PolicyRecord {
  policyNumber: string;
  policyHolder: string;
  propertyManager: string | null;
  property: string;
  start: string;
  end: string | null;
  deductible: number;
}

function loadPolicies(): PolicyRecord[] {
  const __filename = fileURLToPath(import.meta.url);
  // Navigate from packages/stage2/src/index.ts to project root
  const projectRoot = resolve(__filename, "../../../..");
  const policyPath = join(projectRoot, "stammdaten/vertragsbestand.json");
  const data = readFileSync(policyPath, "utf-8");
  return JSON.parse(data);
}

function isPolicyValid(policy: PolicyRecord, incidentDate: string): boolean {
  if (new Date(incidentDate) < new Date(policy.start)) return false;
  if (policy.end && new Date(incidentDate) > new Date(policy.end)) return false;
  return true;
}

function isPropertyDamage(claim: Claim, policies: PolicyRecord[]): boolean {
  // T2-REQ-003: Eigenschaden – wenn die Beschreibung auf selbst genutztes Gebäude hinweist
  const description = (claim.stage1?.description || "").toLowerCase();

  // Beschreibung enthält Hinweise auf Eigennutzung
  const isSelfOccupied = description.includes("selbst genutzt") ||
    description.includes("selbst bewohnt") ||
    description.includes("selbst bewohnter");

  // Kein Hinweis auf Vermietung
  const notRented = !description.includes("vermietet");

  return isSelfOccupied && notRented;
}

function isThirdPartyDamage(claim: Claim, policies: PolicyRecord[]): boolean {
  // T2-REQ-001/002/003: Drittschaden – prüfe zuerst auf Eigenschaden

  // T2-REQ-003: Wenn es Eigenschaden ist, ist es kein Drittschaden
  if (isPropertyDamage(claim, policies)) {
    return false;
  }

  // T2-REQ-001/002: Wenn Personenschaden, ist es Drittschaden
  if (claim.stage1?.damageType === "Personenschaden") {
    return true;
  }

  const damagedItem = claim.stage1?.damagedItem;
  if (!damagedItem) return false;
  const thirdPartyKinds = ["Fahrzeug", "Fenster", "Einrichtungsgegenstand"];
  return thirdPartyKinds.includes(damagedItem.kind);
}

function getDateOnly(dateStr: string): Date {
  const inputDate = new Date(dateStr);

  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const berlinDateStr = formatter.format(inputDate);
  const [year, month, day] = berlinDateStr.split('-').map(Number);

  // Create UTC midnight for this Berlin date
  const utcMidnight = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));

  // Check what Berlin date this UTC moment represents
  const berlinCheck = formatter.format(utcMidnight);

  if (berlinCheck === berlinDateStr) {
    return utcMidnight;
  }

  // Calculate offset
  const [checkYear, checkMonth, checkDay] = berlinCheck.split('-').map(Number);
  const targetMs = new Date(year, month - 1, day).getTime();
  const checkMs = new Date(checkYear, checkMonth - 1, checkDay).getTime();
  const offsetMs = checkMs - targetMs;

  return new Date(utcMidnight.getTime() - offsetMs);
}

function isReportedInTime(reportedAt: string, incidentDate: string): boolean {
  // T2-REQ-001: Frist ist 6 × 30 = 180 Tage (volle Tage, nicht Stunden). Frist wird in deutscher Zeit (Europe/Berlin) gezählt.
  const incidentDateOnly = getDateOnly(incidentDate);
  const reportedDateOnly = getDateOnly(reportedAt);

  const diffMs = reportedDateOnly.getTime() - incidentDateOnly.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  return diffDays <= 180;
}

function isLateReport(reportedAt: string, incidentDate: string): boolean {
  // T2-REQ-002: Meldung ist verspätet, wenn sie mehr als 6 Kalendermonatem nach dem Schadentag erfolgt
  const incidentDateOnly = getDateOnly(incidentDate);
  const reportedDateOnly = getDateOnly(reportedAt);

  const incidentYear = incidentDateOnly.getUTCFullYear();
  const incidentMonth = incidentDateOnly.getUTCMonth();
  const incidentDay = incidentDateOnly.getUTCDate();

  let deadlineYear = incidentYear;
  let deadlineMonth = incidentMonth + 6;

  if (deadlineMonth > 11) {
    deadlineYear += Math.floor(deadlineMonth / 12);
    deadlineMonth = deadlineMonth % 12;
  }

  // Handle month-end overflow: if the deadline month has fewer days than the incident day, use the last day of the deadline month
  const lastDayOfDeadlineMonth = new Date(Date.UTC(deadlineYear, deadlineMonth + 1, 0)).getUTCDate();
  const deadlineDay = Math.min(incidentDay, lastDayOfDeadlineMonth);

  const deadline = new Date(Date.UTC(deadlineYear, deadlineMonth, deadlineDay));
  return reportedDateOnly > deadline;
}

/**
 * Stage 2: Deckungsprüfung.
 * Prüft, ob für den gemeldeten Schaden Versicherungsschutz besteht.
 *
 * Regeln: schreibt nur in `claim.stage2`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Schadenbewertung (Task 3).
 */
export function run(claim: Claim): Claim {
  // T2-REQ-001/002/003: Deckungsprüfung mit Spätmeldungsbehandlung und Eigenschaden
  const policies = loadPolicies();
  const policyNumber = claim.stage1?.policyNumber;
  const policy = policies.find((p) => p.policyNumber === policyNumber);

  let coverageDecision: Stage2Block["coverageDecision"] = "nicht gedeckt";
  let reasoning: string = "";
  let hints: string[] = [];

  if (!claim.stage1?.incidentDate || !claim.stage1?.reportedAt) {
    reasoning = "Schadentag oder Meldezeitpunkt fehlen.";
  } else if (!policy) {
    reasoning = "Versicherungsnehmer unbekannt.";
  } else if (!isPolicyValid(policy, claim.stage1?.incidentDate)) {
    reasoning = "Versicherungsvertrag war am Schadentag nicht aktiv.";
  } else if (isPropertyDamage(claim, policies)) {
    // T2-REQ-003: Eigenschaden am eigenen Gebäude
    reasoning = "Dies ist ein Schaden am eigenen Gebäude und wird durch die Wohngebäudeversicherung abgedeckt. Die Gebäudehaftpflicht ist nicht zuständig.";
  } else if (!isThirdPartyDamage(claim, policies)) {
    reasoning = "Schaden ist kein versicherter Drittschaden.";
  } else {
    // T2-REQ-002: Prüfe Frist und Spätmeldung
    const isLate = isLateReport(claim.stage1?.reportedAt, claim.stage1?.incidentDate);

    if (isLate) {
      coverageDecision = "unter Vorbehalt";
      reasoning = "Schaden wurde zu spät gemeldet (Spätmeldung ist eine Obliegenheitsverletzung). Die Bewertung berücksichtigt diesen Hinweis.";
    } else {
      coverageDecision = "gedeckt";
      reasoning = "Versicherungsvertrag bestand am Schadentag. Es handelt sich um einen gedeckten Drittschaden, der fristgerecht gemeldet wurde.";
    }

    // T2-REQ-002: Extrahiere Winterdienst-Hinweise aus der Beschreibung
    const description = claim.stage1?.description || "";
    if (description.includes("Winterdienst")) {
      const winterdienstMatch = description.match(/[^.!?]*Winterdienst[^.!?]*/i);
      if (winterdienstMatch) {
        hints.push(winterdienstMatch[0].trim());
      }
    }
  }

  const completedAt = new Date().toISOString();

  const updatedClaim: Claim = {
    ...claim,
    meta: {
      ...claim.meta,
      currentStage: 3,
    },
    stage2: {
      completedAt,
      coverageDecision,
      reasoning,
      deductible: policy?.deductible,
      hints: hints.length > 0 ? hints : undefined,
    },
    trace: [
      ...claim.trace,
      {
        stage: 2,
        at: completedAt,
        action: "geprüft",
      },
    ],
  };

  return updatedClaim;
}
