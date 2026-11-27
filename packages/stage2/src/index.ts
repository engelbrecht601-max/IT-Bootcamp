import type { Claim, TraceEntry } from "./claim.js";
import { readFileSync } from "fs";
import { dirname } from "path";
import { fileURLToPath } from "url";

export type { Claim } from "./claim.js";

// T2-REQ-001: Load contract data from stammdaten/vertragsbestand.json
const __dirname = dirname(fileURLToPath(import.meta.url));
const contractData = JSON.parse(
  readFileSync(`${__dirname}/../../../stammdaten/vertragsbestand.json`, "utf-8")
);
const contracts: Record<string, { start: string; end: string | null; deductible: number }> = {};
for (const contract of contractData) {
  contracts[contract.policyNumber] = {
    start: contract.start,
    end: contract.end,
    deductible: contract.deductible
  };
}

function isContractValidOnDate(contract: { start: string; end: string | null }, date: string): boolean {
  // T2-REQ-001: Prüfe, ob Vertrag am Schadentag bestand (erster und letzter Tag sind gedeckt)
  const contractStart = new Date(contract.start);
  const contractEnd = contract.end ? new Date(contract.end) : null;
  const incidentDate = new Date(date);

  return incidentDate >= contractStart && (!contractEnd || incidentDate <= contractEnd);
}

function isThirdPartyDamage(description: string): boolean {
  // T2-REQ-001: Prüfe, ob es ein Drittschaden ist (nicht Eigenschaden des Versicherungsnehmers)
  const keywords = ["nachbar", "passant", "fahrzeug", "auto", "dritter", "anderer"];
  return keywords.some(keyword => description.toLowerCase().includes(keyword));
}

function isLateReport(incidentDate: string, reportedDate: string): boolean {
  // T2-REQ-001: Prüfe, ob Meldung verspätet ist (mehr als 2 Monate später)
  const incident = new Date(incidentDate);
  const reported = new Date(reportedDate);
  const daysDiff = (reported.getTime() - incident.getTime()) / (1000 * 60 * 60 * 24);
  return daysDiff > 60;
}

function formatDaysDifference(daysDiff: number): string {
  // T2-REQ-002: Format days difference as human-readable duration
  if (daysDiff < 7) {
    return `${Math.round(daysDiff)} Tag${Math.round(daysDiff) !== 1 ? "e" : ""}`;
  } else if (daysDiff < 30) {
    const weeks = Math.round(daysDiff / 7);
    return `${weeks} Woche${weeks !== 1 ? "n" : ""}`;
  } else {
    const months = Math.round(daysDiff / 30);
    return `${months} Monat${months !== 1 ? "e" : ""}`;
  }
}

function isWinterServiceCase(description: string): boolean {
  // T2-REQ-002: Check if this is a winter service obligation case
  // A case qualifies if it mentions winter/snow damage AND shows clear signs of winter service relevance
  const desc_lower = description.toLowerCase();

  // Look for winter/snow damage indicators with word boundaries to avoid false matches like "Preis" matching "eis"
  const hasWinterDamage = /\b(schnee|eis|glätte|glatt|frost|schneeschaufel|streudienst|winterdienst|glatteis|schneelast)\b/.test(desc_lower) || /vereist/.test(desc_lower);

  // Look for property/obligation-related keywords
  const hasPropertyContext = /\b(gehweg|gehwegen|eingang|treppen|treppe|auffahrt|parkplatz|dach|rinne|gutter)\b/.test(desc_lower);

  // Winter damage in context of property access/safety (falls, slips, etc.)
  const hasDamageEvent = /\b(sturz|rutsch|ausgerutscht|gefallen)\b/.test(desc_lower);

  // Must have winter damage AND either property context or damage event
  return hasWinterDamage && (hasPropertyContext || hasDamageEvent);
}

/**
 * Stage 2: Deckungsprüfung.
 * Prüft, ob für den gemeldeten Schaden Versicherungsschutz besteht.
 *
 * Regeln: schreibt nur in `claim.stage2`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Schadenbewertung (Task 3).
 */
export function run(claim: Claim): Claim {
  // T2-REQ-001: Versicherungsschutz prüfen
  const policyNumber = (claim.stage1?.policyNumber as string) || "";
  const incidentDate = (claim.stage1?.incidentDate as string) || "";
  const reportedDate = (claim.stage1?.reportedAt as string) || "";
  const description = (claim.stage1?.description as string) || "";

  const contract = contracts[policyNumber];

  let coverageDecision: "gedeckt" | "nicht gedeckt" | "unter Vorbehalt" = "nicht gedeckt";
  let reasoning = "";
  let hints: string[] = [];

  if (!contract) {
    reasoning = `Vertragsnummer ${policyNumber} nicht im Bestand gefunden.`;
    coverageDecision = "nicht gedeckt";
  } else if (!isContractValidOnDate(contract, incidentDate)) {
    reasoning = `Vertrag war am Schadentag ${incidentDate} nicht aktiv.`;
    coverageDecision = "nicht gedeckt";
  } else if (isLateReport(incidentDate, reportedDate)) {
    // T2-REQ-002: Spätmeldung erkannt und unter Vorbehalt kennzeichnen
    const incident = new Date(incidentDate);
    const reported = new Date(reportedDate);
    const daysDiff = (reported.getTime() - incident.getTime()) / (1000 * 60 * 60 * 24);
    const duration = formatDaysDifference(daysDiff);
    reasoning = `Spätmeldung: Der Schaden wurde ${duration} nach dem Ereignis gemeldet. Deckung unter Vorbehalt aufgrund von Obliegenheitsverletzung.`;
    coverageDecision = "unter Vorbehalt";
    // Hinweis zur Bewertung
    if (isWinterServiceCase(description)) {
      hints.push("Winterdienst-Obliegenheit zu prüfen.");
    }
  } else if (!isThirdPartyDamage(description)) {
    reasoning = "Der Schaden ist kein Drittschaden und daher nicht in der Gebäudehaftpflicht gedeckt.";
    coverageDecision = "nicht gedeckt";
  } else {
    reasoning = "Vertrag aktiv, Drittschaden, rechtzeitig gemeldet. Deckung bewilligt.";
    coverageDecision = "gedeckt";
  }

  const now = new Date().toISOString();
  const traceEntry: TraceEntry = {
    stage: 2,
    at: now,
    action: "geprüft",
    note: `Deckungsentscheidung: ${coverageDecision}`
  };

  return {
    ...claim,
    stage2: {
      ...claim.stage2,
      coverageDecision,
      deductible: coverageDecision !== "nicht gedeckt" ? contract?.deductible : undefined,
      hints: hints.length > 0 ? hints : undefined,
      reasoning,
      completedAt: now
    },
    trace: [...claim.trace, traceEntry],
    meta: {
      ...claim.meta,
      currentStage: 3
    }
  };
}
