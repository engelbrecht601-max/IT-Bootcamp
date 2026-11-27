// Der Claim-Envelope, wie ihn dieser Task sieht. Maßgeblich ist contracts/claim.schema.json;
// dieser Typ wird von der Person des Tasks mitgepflegt, wenn ihr Block durch Änderungsanträge wächst.

export type StageNumber = 1 | 2 | 3 | 4;

export interface TraceEntry {
  stage: StageNumber;
  at: string;
  action: "erfasst" | "geprüft" | "bewertet" | "reguliert" | "abgebrochen";
  note?: string;
}

/** Die Meldung, wie sie eingegangen ist. Gehört keiner Stage, niemand ändert sie (siehe contracts/claim.schema.json). */
export interface Report {
  receivedAt: string;
  channel: "Formular" | "Telefon" | "Brief" | "E-Mail";
  /** Angaben in den Worten der meldenden Person, ungeprüft: z. B. policyNumber "gh 4711023". */
  answers: Record<string, string>;
}

/** Der Block der Schadenaufnahme, siehe contracts/claim.schema.json (stage1). */
export interface Stage1Block {
  completedAt: string;
  policyNumber: string;
  incidentDate: string;
  reportedAt: string;
  damageType: "Personenschaden" | "Sachschaden" | "Vermögensschaden";
  description: string;
  claimant: { name: string; contact?: string };
  claimedAmount?: number;
  costEstimate?: number;
  damagedItem?: {
    kind: "Fahrzeug" | "Einrichtungsgegenstand" | "Gebäudeteil" | "Sonstiges";
    ageYears?: number;
    label?: string;
  };
  injury?: string;
  isComplete?: boolean;
  isOverdue?: boolean;
  [key: string]: unknown;
}

export interface Claim {
  claimId: string;
  meta: {
    contractVersion: string;
    createdAt: string;
    currentStage: StageNumber;
    testCase?: "Standardfall" | "Grenzfall" | "Ablehnungskandidat";
  };
  trace: TraceEntry[];
  error?: { stage: StageNumber; code: string; message: string };
  report?: Report;
  stage1?: Stage1Block;
  stage2?: Record<string, unknown>;
  stage3?: Record<string, unknown>;
  stage4?: Record<string, unknown>;
}
