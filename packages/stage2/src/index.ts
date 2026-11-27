import type { Claim, Stage2Block } from "./claim.js";
import { readFileSync } from "fs";
import { join, resolve } from "path";
import { fileURLToPath } from "url";

export type { Claim } from "./claim.js";

interface PolicyRecord {
  policyNumber: string;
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

function isThirdPartyDamage(claim: Claim): boolean {
  // T2-REQ-001: Drittschaden ist fremdes Eigentum (Fahrzeug, Fenster, Einrichtung).
  // Ob Mensch oder Sache betroffen ist, spielt laut Fachperson keine Rolle (Eigenschaden und Spätmeldung: T2-REQ-002/003).
  const damagedItem = claim.stage1?.damagedItem;
  if (!damagedItem) return false;
  const thirdPartyKinds = ["Fahrzeug", "Fenster", "Einrichtungsgegenstand"];
  return thirdPartyKinds.includes(damagedItem.kind);
}

function isReportedInTime(reportedAt: string, incidentDate: string): boolean {
  // T2-REQ-001: Frist ist 6 × 30 = 180 Tage (volle Tage, nicht Stunden). Frist wird in deutscher Zeit (Europe/Berlin) gezählt.
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const incidentStr = formatter.format(new Date(incidentDate));
  const reportedStr = formatter.format(new Date(reportedAt));

  const incidentDateOnly = new Date(incidentStr);
  const reportedDateOnly = new Date(reportedStr);

  const diffMs = reportedDateOnly.getTime() - incidentDateOnly.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  return diffDays <= 180;
}

/**
 * Stage 2: Deckungsprüfung.
 * Prüft, ob für den gemeldeten Schaden Versicherungsschutz besteht.
 *
 * Regeln: schreibt nur in `claim.stage2`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Schadenbewertung (Task 3).
 */
export function run(claim: Claim): Claim {
  // T2-REQ-001: Standardfall durchprüfen und freigeben
  const policies = loadPolicies();
  const policyNumber = claim.stage1?.policyNumber;
  const policy = policies.find((p) => p.policyNumber === policyNumber);

  let coverageDecision: Stage2Block["coverageDecision"] = "nicht gedeckt";
  let reasoning: string = "";

  if (!claim.stage1?.incidentDate || !claim.stage1?.reportedAt) {
    reasoning = "Schadentag oder Meldezeitpunkt fehlen.";
  } else if (!policy) {
    reasoning = "Versicherungsnehmer unbekannt.";
  } else if (!isPolicyValid(policy, claim.stage1?.incidentDate)) {
    reasoning = "Versicherungsvertrag war am Schadentag nicht aktiv.";
  } else if (!isThirdPartyDamage(claim)) {
    reasoning = "Schaden ist kein versicherter Drittschaden.";
  } else if (!isReportedInTime(claim.stage1?.reportedAt, claim.stage1?.incidentDate)) {
    reasoning = "Schaden wurde nicht innerhalb von 6 Monaten gemeldet.";
  } else {
    coverageDecision = "gedeckt";
    reasoning = "Versicherungsvertrag bestand am Schadentag. Es handelt sich um einen gedeckten Drittschaden, der fristgerecht gemeldet wurde.";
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
