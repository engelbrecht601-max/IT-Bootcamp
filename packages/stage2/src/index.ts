import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

interface PolicyMasterData {
  policyNumber: string;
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

function isCovered(policyNumber: string, incidentDate: string): { covered: boolean; deductible?: number } {
  const policies = loadPolicies();
  const policy = policies.find((p) => p.policyNumber.toUpperCase() === policyNumber.toUpperCase());

  if (!policy) {
    return { covered: false };
  }

  const incident = new Date(incidentDate);
  const start = new Date(policy.start);
  const end = policy.end ? new Date(policy.end) : null;

  const isBetween = incident >= start && (!end || incident <= end);

  return {
    covered: isBetween,
    deductible: isBetween ? policy.deductible : undefined,
  };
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

  const { covered, deductible } = isCovered(policyNumber, incidentDate);

  const updatedClaim: Claim = {
    ...claim,
    stage2: {
      ...claim.stage2,
      coverageDecision: covered ? "gedeckt" : "nicht gedeckt",
      deductible: covered ? deductible : undefined,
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
