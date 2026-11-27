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

export interface Stage1 {
  completedAt?: string;
  costEstimate?: number;
  damagedItem?: string;
  injury?: string;
  lossOfEarnings?: number;
  painAndSuffering?: number;
  policyNumber?: string;
  incidentDate?: string;
  reportedAt?: string;
  damageType?: string;
  description?: string;
  claimant?: { name?: string; contact?: string };
}

export interface Stage2 {
  completedAt?: string;
  coverageDecision?: string;
  reasoning?: string;
  deductible?: number;
  hints?: string[];
  liabilityQuota?: number;
}

export interface Stage3 {
  completedAt?: string;
  assessedAmount?: number;
  calculation?: string;
  provisional?: boolean;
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
  stage1?: Stage1;
  stage2?: Stage2;
  stage3?: Stage3;
  stage4?: Record<string, unknown>;
}
