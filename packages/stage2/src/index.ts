import type { Claim, TraceEntry } from "./claim.js";

export type { Claim } from "./claim.js";

// T2-REQ-001: Mock contract data for testing
const contracts: Record<string, { start: string; end: string | null; deductible: number }> = {
  "GH-4711023": { start: "2019-03-01", end: null, deductible: 250 },
  "GH-4711587": { start: "2021-01-15", end: null, deductible: 250 },
  "GH-4712390": { start: "2020-07-01", end: null, deductible: 250 },
  "GH-4700001": { start: "2015-01-01", end: "2023-12-31", deductible: 250 }
};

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

  if (!contract) {
    reasoning = `Vertragsnummer ${policyNumber} nicht im Bestand gefunden.`;
    coverageDecision = "nicht gedeckt";
  } else if (!isContractValidOnDate(contract, incidentDate)) {
    reasoning = `Vertrag war am Schadentag ${incidentDate} nicht aktiv.`;
    coverageDecision = "nicht gedeckt";
  } else if (!isThirdPartyDamage(description)) {
    reasoning = "Der Schaden ist kein Drittschaden und daher nicht in der Gebäudehaftpflicht gedeckt.";
    coverageDecision = "nicht gedeckt";
  } else if (isLateReport(incidentDate, reportedDate)) {
    reasoning = `Spätmeldung: Der Schaden wurde mehr als 2 Monate nach dem Ereignis gemeldet. Deckung unter Vorbehalt.`;
    coverageDecision = "unter Vorbehalt";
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
      deductible: contract?.deductible ?? 250,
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
