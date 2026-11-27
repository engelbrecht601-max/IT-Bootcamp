import type { Claim } from "./claim.js";

export type { Claim } from "./claim.js";

/**
 * Stage 1: Schadenaufnahme.
 * Nimmt die Schadenmeldung auf und legt die Grunddaten des Vorgangs an.
 *
 * Regeln: schreibt nur in `claim.stage1`, hängt genau einen Trace-Eintrag an, löscht nie Felder.
 * Übergabe an: Deckungsprüfung (Task 2).
 */
export function run(claim: Claim): Claim {
  // T1-REQ-001: Prüfe Pflichtangaben und lege den Vorgang an
  const answers = claim.report?.answers ?? {};
  const now = new Date().toISOString();

  // T1-REQ-001 (Kriterium 5): Leere Strings, reine Leerzeichen, null und undefined gelten als fehlend
  const isValidValue = (value: unknown): value is string =>
    typeof value === "string" && value.trim().length > 0;

  // T1-REQ-001 (Kriterien 3, 4, 7, 8): Abbruch ohne stage1-Block, genau ein Trace-Eintrag "abgebrochen"
  const abort = (code: string, message: string): Claim => ({
    ...claim,
    error: { stage: 1, code, message },
    trace: [...claim.trace, { stage: 1, at: now, action: "abgebrochen" }],
  });

  // T1-REQ-001 (Kriterien 6, 7): Schadentag lesen: "1.11.2026", "01.11.26" oder "2026-11-01"; sonst undefined
  const parseDate = (input: string): string | undefined => {
    const text = input.trim();
    let year: number;
    let month: number;
    let day: number;
    const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const german = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})$/);
    if (iso) {
      [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    } else if (german) {
      [day, month] = [Number(german[1]), Number(german[2])];
      year = german[3].length === 2 ? 2000 + Number(german[3]) : Number(german[3]);
    } else {
      return undefined;
    }
    // Tage, die es im Kalender nicht gibt (31.02.), gelten als nicht lesbar
    const check = new Date(Date.UTC(year, month - 1, day));
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
      return undefined;
    }
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  // T1-REQ-001 (Kriterium 4): übrige Pflichtangaben, in der Reihenfolge des Interviews
  const requiredFields: Array<[string, string]> = [
    ["policyNumber", "Versicherungsscheinnummer"],
    ["incidentDate", "Schadentag"],
    ["description", "Hergang"],
    ["claimantName", "Name des Anspruchstellers"],
  ];
  const missingField = requiredFields.find(([field]) => !isValidValue(answers[field]));
  if (missingField) {
    return abort("UNVOLLSTAENDIGE_MELDUNG", `Pflichtangabe fehlt: ${missingField[1]}`);
  }

  // T1-REQ-001 (Kriterien 2, 3): Schadensart. Verletzung hat Vorrang (Personenschaden), sonst Sachschaden.
  const stated = answers.damageType?.trim();
  let damageType: "Personenschaden" | "Sachschaden" | "Vermögensschaden" | undefined;
  if (isValidValue(answers.injury)) {
    damageType = "Personenschaden";
  } else if (stated === "Personenschaden" || stated === "Sachschaden" || stated === "Vermögensschaden") {
    damageType = stated;
  } else if (isValidValue(answers.damagedItem)) {
    damageType = "Sachschaden";
  }
  if (!damageType) {
    return abort("UNVOLLSTAENDIGE_MELDUNG", "Pflichtangabe fehlt: Schadensart");
  }

  // T1-REQ-001 (Kriterium 7): "gestern" o. Ä.: Tag nicht sicher lesbar, gilt als fehlend
  const incidentDate = parseDate(answers.incidentDate);
  if (!incidentDate) {
    return abort("UNVOLLSTAENDIGE_MELDUNG", "Pflichtangabe fehlt: Schadentag (nicht lesbar)");
  }
  // T1-REQ-001 (Kriterium 8): lesbarer Tag nach dem Tag der Meldung
  const receivedDay = claim.report?.receivedAt?.slice(0, 10);
  if (receivedDay && incidentDate > receivedDay) {
    return abort("UNGUELTIGER_SCHADENTAG", "Der Schadentag liegt nach dem Tag der Meldung.");
  }

  // Hilfsfunktionen für die Transformation
  const normalizePolicyNumber = (input: string): string => {
    // Remove whitespace, uppercase, then insert hyphen between letters and digits
    const cleaned = input.replace(/\s+/g, "").toUpperCase();
    const match = cleaned.match(/^([A-Z]+)(\d+)$/);
    if (match) {
      return `${match[1]}-${match[2]}`;
    }
    return cleaned;
  };

  const parseAmount = (input: string): number => {
    // Format: "2.340 €" oder "8.900 € (Angebot Schreinerei)" → 8900.0
    const match = input.match(/[\d.,]+/);
    if (!match) return 0;
    return parseFloat(match[0].replace(/\./g, "").replace(",", "."));
  };

  const getDamagedItemKind = (description: string): "Fahrzeug" | "Einrichtungsgegenstand" | "Gebäudeteil" | "Sonstiges" => {
    const lower = description.toLowerCase();
    if (lower.includes("auto") || lower.includes("fahrzeug")) {
      return "Fahrzeug";
    } else if (lower.includes("haus") || lower.includes("gebäude") || lower.includes("dach")) {
      return "Gebäudeteil";
    } else if (lower.includes("möbel") || lower.includes("küche") || lower.includes("parkett") || lower.includes("einrichtung")) {
      return "Einrichtungsgegenstand";
    }
    return "Sonstiges";
  };

  const getItemAge = (input: string): number | undefined => {
    const match = input.match(/(\d{4})/);
    if (match) {
      const yearBuilt = parseInt(match[1], 10);
      return new Date().getFullYear() - yearBuilt;
    }
    return undefined;
  };

  // Baue stage1 Block
  const claimedAmount = answers.claimedAmount ? parseAmount(answers.claimedAmount) : undefined;
  const costEstimate = answers.costEstimate ? parseAmount(answers.costEstimate) : undefined;

  const damagedItem = answers.damagedItem
    ? {
        kind: getDamagedItemKind(answers.damagedItem),
        ageYears: getItemAge(answers.damagedItem),
        label: answers.damagedItem.split(",")[0].trim(),
      }
    : undefined;

  return {
    ...claim,
    stage1: {
      completedAt: now,
      policyNumber: normalizePolicyNumber(answers.policyNumber),
      incidentDate,
      reportedAt: claim.report?.receivedAt ?? now,
      damageType,
      description: answers.description,
      claimant: {
        name: answers.claimantName,
        ...(answers.claimantContact && { contact: answers.claimantContact }),
      },
      ...(claimedAmount !== undefined && { claimedAmount }),
      ...(costEstimate !== undefined && { costEstimate }),
      ...(damagedItem && { damagedItem }),
      ...(answers.injury && { injury: answers.injury }),
      // T1-REQ-001 (Kriterium 1): Pflichtangaben und Schadensart sind bis hierher geprüft
      isComplete: true,
    },
    trace: [
      ...claim.trace,
      {
        stage: 1,
        at: now,
        action: "erfasst",
      },
    ],
    meta: {
      ...claim.meta,
      currentStage: 2,
    },
  };
}
