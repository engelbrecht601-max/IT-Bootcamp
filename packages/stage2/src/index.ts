import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

interface PolicyMasterData {
  policyNumber: string;
  policyHolder: string;
  propertyManager: string | null;
  property: string;
  deductible: number;
  start: string;
  end: string | null;
}

// T2-REQ-001: Versicherungsschutz prüfen und bestätigen
function loadPolicies(): PolicyMasterData[] {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);
  const policyFile = join(__dirname, "../../../stammdaten/vertragsbestand.json");
  const content = readFileSync(policyFile, "utf8");
  return JSON.parse(content);
}

function isCovered(policyNumber: string): { covered: boolean; deductible?: number; policyHolder?: string; propertyManager?: string | null } {
  const policies = loadPolicies();
  const policy = policies.find((p) => p.policyNumber.toUpperCase() === policyNumber.toUpperCase());

  if (!policy) {
    return { covered: false };
  }

  const today = new Date();
  const end = policy.end ? new Date(policy.end) : null;

  // T2-REQ-001: Schaden ist gedeckt, wenn Vertrag heute noch aktiv ist
  const isActive = !end || end >= today;

  return {
    covered: isActive,
    deductible: isActive ? policy.deductible : undefined,
    policyHolder: policy.policyHolder,
    propertyManager: policy.propertyManager,
  };
}

// T2-REQ-002: Check if more than 6 months have passed between incident and report
function isLateReport(incidentDateStr: string, reportedAtStr: string): boolean {
  const incidentDate = new Date(incidentDateStr);
  const reportedDate = new Date(reportedAtStr);

  // Calculate the date 6 months after the incident
  const sixMonthsAfter = new Date(incidentDate);
  sixMonthsAfter.setMonth(sixMonthsAfter.getMonth() + 6);

  // Report is late if it arrives after the 6-month deadline
  return reportedDate > sixMonthsAfter;
}

/**
 * Stage 2: Deckungsprüfung.
 * Prüft, ob für den gemeldeten Schaden Versicherungsschutz besteht.
 *
 * Regeln: schreibt nur in `claim.stage2`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Schadenbewertung (Task 3).
 */
export function run(claim: Claim): Claim {
  const policyNumber = claim.stage1?.policyNumber as string;
  const incidentDate = claim.stage1?.incidentDate as string;
  const reportedAt = claim.stage1?.reportedAt as string;
  const damageType = claim.stage1?.damageType as string;
  const description = claim.stage1?.description as string;
  const claimant = claim.stage1?.claimant;

  const { covered, deductible, policyHolder, propertyManager } = isCovered(policyNumber);

  let coverageDecision = covered ? "gedeckt" : "nicht gedeckt";
  let finalDeductible = covered ? deductible : undefined;
  const hints: string[] = [];

  // T2-REQ-003: Check if damage is to insured's own property by analyzing the damage description
  if (covered && damageType === "Sachschaden") {
    const lowerDescription = (description || "").toLowerCase();

    // Clear indicators of damage to insured's own property
    const ownPropertyPatterns = [
      "einbauküche des eigentümers",
      "vom eigentümer selbst genutzte",
      "des eigentümers beschädigt",
      "vom versicherungsnehmer selbst genutzt"
    ];
    const isOwnPropertyDamage = ownPropertyPatterns.some((pattern) =>
      lowerDescription.includes(pattern)
    );

    // Clear indicators of damage in third-party property (neighbor or tenant)
    const thirdPartyPatterns = [
      "nachbarwohnung",
      "vom mieter bewohnt",
      "vom mieter genutzt",
      "mieterin",
      "gemeldet durch den dortigen eigentümer",
      "gemeldet durch die hausverwaltung"
    ];
    const isThirdPartyDamage = thirdPartyPatterns.some((pattern) =>
      lowerDescription.includes(pattern)
    );

    // Einliegerwohnung: only covered if explicitly linked to third-party (tenant)
    const hasEinliegerwohnung = lowerDescription.includes("einliegerwohnung");
    const isClearlyInsuredProperty = hasEinliegerwohnung && !isThirdPartyDamage;

    if (isOwnPropertyDamage || isClearlyInsuredProperty) {
      // T2-REQ-003: Property damage to insured's own property is not covered
      coverageDecision = "nicht gedeckt";
      finalDeductible = undefined;
      hints.push("Eigentumsschaden am Gebäude des Versicherungsnehmers");
    } else if (isThirdPartyDamage) {
      // T2-REQ-003: Damage in third-party property is covered (third-party liability)
      hints.push("kein Eigentumsschaden");
    } else {
      // Unclear or ambiguous case: conservative approach, treat as property damage
      coverageDecision = "nicht gedeckt";
      finalDeductible = undefined;
      hints.push("Eigentumsschaden am Gebäude des Versicherungsnehmers");
    }
  }
  // T2-REQ-002: Check for late reporting
  if (coverageDecision === "gedeckt" && incidentDate && reportedAt && isLateReport(incidentDate, reportedAt)) {
    coverageDecision = "unter Vorbehalt";
    hints.push("Spätmeldung: Die Meldung ist über sechs Monate nach dem Schadenereignis eingegangen.");
  }

  const updatedClaim: Claim = {
    ...claim,
    stage2: {
      ...claim.stage2,
      coverageDecision,
      deductible: finalDeductible,
      hints: hints.length > 0 ? hints : undefined,
      completedAt: new Date().toISOString(),
    },
    trace: [
      ...claim.trace,
      {
        stage: 2,
        at: new Date().toISOString(),
        action: "geprüft",
      },
    ],
    meta: {
      ...claim.meta,
      currentStage: 3,
    },
  };

  return updatedClaim;
}
