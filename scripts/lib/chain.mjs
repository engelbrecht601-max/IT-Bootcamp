// Vergleicht, was die Kette der Gruppe aus einer Meldung macht, mit der Musterakte am Ende (fixtures/4-ende).
// Jede Station kann für sich geprüft sein, und die Akte kommt trotzdem falsch an, weil eine Station eine Angabe
// nicht weitergibt. Die Übergabe sagt das klar, statt "läuft durch" zu melden.
import { TASKS } from "./tasks.mjs";

const euro = (n) => `${Number(n).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const yesNo = (b) => (b ? "ja" : "nein");

/** Die Ergebnisse, an denen man eine Abweichung merkt, in der Reihenfolge der Stationen. */
const CHECKS = [
  { stage: 1, key: "damageType", label: "die Schadenart" },
  { stage: 2, key: "coverageDecision", label: "die Entscheidung" },
  { stage: 3, key: "assessedAmount", label: "den Betrag", show: euro },
  { stage: 3, key: "provisional", label: "vorläufig", show: yesNo, optional: true },
  { stage: 4, key: "settlementDecision", label: "das Ergebnis" },
  { stage: 4, key: "payoutAmount", label: "die Auszahlung", show: euro },
];

/** Angaben in Alltagssprache, für den Satz "… gibt … nicht weiter". */
const FIELD_WORDS = {
  damagedItem: "was beschädigt ist",
  injury: "die Verletzung",
  lossOfEarnings: "den Verdienstausfall",
  costEstimate: "den Kostenvoranschlag",
  claimedAmount: "die Forderung",
  deductible: "den Selbstbehalt",
  hints: "die Hinweise an die Bewertung",
  reasoning: "die Begründung",
  calculation: "die Rechnung",
  provisional: "ob die Bewertung vorläufig ist",
  payoutAmount: "den Auszahlungsbetrag",
};

/** Angaben, die die Musterakte nach einer Station hat und die Akte der Gruppe nicht. */
export function missingFields(stage, result, expected) {
  const want = expected?.[`stage${stage}`];
  const have = result?.[`stage${stage}`];
  if (!want || !have) return [];
  return Object.keys(want).filter((k) => k !== "completedAt" && have[k] === undefined);
}

/**
 * Abweichung einer durchgelaufenen Akte von der Musterakte: die erste Station, deren Ergebnis anders ist,
 * und was die Stationen davor nicht weitergegeben haben. Gibt undefined zurück, wenn alles passt oder die
 * Kette noch nicht bis zu dieser Station reicht.
 */
export function chainDeviation(result, expected) {
  if (!result || !expected) return undefined;
  for (const check of CHECKS) {
    const want = expected[`stage${check.stage}`]?.[check.key];
    const block = result[`stage${check.stage}`];
    if (!block) return undefined; // so weit ist die Gruppe noch nicht
    const have = block[check.key];
    const same = check.optional ? Boolean(want) === Boolean(have) : want === have;
    if (same) continue;
    const show = check.show ?? ((v) => `„${v}“`);
    const earlier = [];
    for (let s = 1; s <= check.stage; s++) {
      const fields = missingFields(s, result, expected).filter((f) => !(s === check.stage && f === check.key));
      if (fields.length) earlier.push({ stage: s, fields });
    }
    return {
      stage: check.stage,
      text: `${TASKS[check.stage].name} liefert als ${check.label.replace(/^(die|den|das) /, "")} ${have === undefined ? "nichts" : show(have)}, in der Musterakte steht ${want === undefined ? "nichts" : show(want)}`,
      gaps: earlier.map((e) => ({ stage: e.stage, text: `${TASKS[e.stage].name} gibt ${e.fields.map((f) => FIELD_WORDS[f] ?? f).join(" und ")} nicht weiter` })),
    };
  }
  return undefined;
}
