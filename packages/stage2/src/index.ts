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

function isCovered(policyNumber: string, incidentDate: string): { covered: boolean; deductible?: number; policyHolder?: string; propertyManager?: string | null } {
  const policies = loadPolicies();
  const policy = policies.find((p) => p.policyNumber.toUpperCase() === policyNumber.toUpperCase());

  if (!policy) {
    return { covered: false };
  }

  const incident = new Date(incidentDate);
  const start = new Date(policy.start);
  const end = policy.end ? new Date(policy.end) : null;

  // T2-REQ-001: Schaden ist gedeckt, wenn Vertrag am Schadentag aktiv war
  const isActive = incident >= start && (!end || incident <= end);

  return {
    covered: isActive,
    deductible: isActive ? policy.deductible : undefined,
    policyHolder: policy.policyHolder,
    propertyManager: policy.propertyManager,
  };
}

// T2-REQ-003: Name vergleichen, ohne Groß-/Kleinschreibung und Leerzeichen-Unterschiede
function sameName(a?: string | null, b?: string | null): boolean {
  const norm = (x?: string | null) => (x ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  return norm(a) !== "" && norm(a) === norm(b);
}

// T2-REQ-003: Eigenschaden = Anspruchsteller ist Versicherungsnehmer oder Hausverwaltung,
// oder der Hergang nennt "selbst genutzt"/"selbst bewohnt" ohne "vermietet"
function isOwnDamage(
  claimantName: string | undefined,
  description: string | undefined,
  policyHolder?: string,
  propertyManager?: string | null,
): boolean {
  if (sameName(claimantName, policyHolder) || sameName(claimantName, propertyManager)) {
    return true;
  }
  const text = (description ?? "").toLowerCase();
  const selfUsed = text.includes("selbst genutzt") || text.includes("selbst bewohnt");
  return selfUsed && !text.includes("vermietet");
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
  const claimant = claim.stage1?.claimant as { name?: string } | undefined;

  const { covered, deductible, policyHolder, propertyManager } = isCovered(policyNumber, incidentDate);

  let coverageDecision = covered ? "gedeckt" : "nicht gedeckt";
  let finalDeductible = covered ? deductible : undefined;
  const hints: string[] = [];
  let reasoning = "";

  // T2-REQ-003: Eigenschaden (unabhängig von der Schadensart), Selbstbehalt bleibt erhalten
  if (covered && isOwnDamage(claimant?.name, description, policyHolder, propertyManager)) {
    coverageDecision = "nicht gedeckt";
    finalDeductible = deductible;
    if (sameName(claimant?.name, policyHolder) || sameName(claimant?.name, propertyManager)) {
      reasoning = "Der Anspruchsteller ist der Versicherungsnehmer oder die Hausverwaltung selbst. Die Gebäudehaftpflicht deckt nur Schäden Dritter.";
    } else {
      reasoning = "Der Schaden betrifft selbst genutzte Räume des Versicherungsnehmers. Die Gebäudehaftpflicht deckt nur Schäden Dritter.";
    }
    hints.push(
      "Der Schaden betrifft den Versicherungsnehmer oder selbst genutzte Bereiche. Die Gebäudehaftpflicht deckt nur Schäden Dritter."
    );
  }
  // T2-REQ-002: Check for late reporting
  if (coverageDecision === "gedeckt" && incidentDate && reportedAt && isLateReport(incidentDate, reportedAt)) {
    coverageDecision = "unter Vorbehalt";
    const incidentDateObj = new Date(incidentDate);
    const reportedAtObj = new Date(reportedAt);
    const monthsDiff = Math.round((reportedAtObj.getTime() - incidentDateObj.getTime()) / (1000 * 60 * 60 * 24 * 30.44));
    reasoning = `Der Schaden wurde ${monthsDiff} Monate nach dem Ereignis gemeldet, was eine Obliegenheitsverletzung darstellt. Der Versicherungsschutz wird unter Vorbehalt gestellt.`;
    hints.push("Spätmeldung: Die Meldung ist über sechs Monate nach dem Schadenereignis eingegangen.");
  }

  // T2-REQ-004: Wenn noch keine reasoning gesetzt, normale Deckung dokumentieren
  if (!reasoning) {
    if (coverageDecision === "gedeckt") {
      reasoning = "Der Vertrag war am Schadentag aktiv. Der Schaden ist ein typischer Gebäudehaftpflichtschaden gegenüber Dritten und wird vollständig gedeckt.";
    } else {
      const policies = loadPolicies();
      const policyExists = policies.find((p) => p.policyNumber.toUpperCase() === policyNumber.toUpperCase());

      if (!policyExists) {
        reasoning = "Die Versicherungsnummer ist unbekannt. Die Gebäudehaftpflicht-Police deckt diesen Schaden nicht.";
      } else {
        reasoning = "Der Vertrag war am Schadentag nicht aktiv. Der Schaden ist nicht versichert.";
      }
    }
  }

  const updatedClaim: Claim = {
    ...claim,
    stage2: {
      ...claim.stage2,
      coverageDecision,
      // T2-REQ-004: Begründung der Entscheidung dokumentieren
      reasoning,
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
