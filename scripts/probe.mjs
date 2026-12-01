#!/usr/bin/env node
// Gegenprobe mit abgewandelter Musterakte, ohne eigene Hilfsdateien und ohne zusammengesetzte Shell-Befehle:
//   pnpm probe <1|2|3|4> <testfall> [pfad=wert ...]     Stage mit ihrer Eingangsakte, z. B.
//   pnpm probe 2 standardfall stage1.claimant.name="Marta Albrecht" stage1.incidentDate=2024-01-01
//   pnpm probe ui 4-ende/grenzfall stage4.settlementDecision="in Freigabe"      HTML-Text einer Akte
//   pnpm probe overview                                                        HTML-Text der Startseite
// pfad=wert ändert eine Angabe der Akte (Zahl, true, false oder Text), pfad=null entfernt sie.
// Ausgabe für Stages: eigener Block, neuer Verlaufseintrag, Abbruch und Station danach. Der Prüfer nutzt das,
// um zu sehen, ob sich das Ergebnis ändert, wenn sich die Eingabe ändert.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadFixtures } from "./lib/fixtures.mjs";
import { claimsAt } from "./akten.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const die = (msg) => {
  console.error(`✗ ${msg}\nAufruf: pnpm probe <1|2|3|4|ui|overview> <testfall> [pfad=wert ...]`);
  process.exit(64);
};

/** "250" → 250, "true" → true, "null" → undefined (Angabe entfernen), sonst Text ohne umschließende Anführungszeichen. */
export function parseValue(raw) {
  const text = String(raw).replace(/^(["'])(.*)\1$/s, "$2");
  if (text === "null") return undefined;
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(text) && String(raw) === text) return Number(text);
  return text;
}

/** Setzt oder entfernt eine Angabe an einem Pfad wie "stage1.claimant.name". Ändert die Akte selbst. */
export function setPath(claim, path, value) {
  const keys = path.split(".");
  let node = claim;
  for (const key of keys.slice(0, -1)) {
    if (node[key] === undefined || node[key] === null || typeof node[key] !== "object") node[key] = {};
    node = node[key];
  }
  if (value === undefined) delete node[keys.at(-1)];
  else node[keys.at(-1)] = value;
  return claim;
}

export function applyChanges(claim, changes) {
  const out = structuredClone(claim);
  for (const change of changes) {
    const at = change.indexOf("=");
    if (at < 1) throw new Error(`"${change}" ist keine Änderung der Form pfad=wert`);
    setPath(out, change.slice(0, at), parseValue(change.slice(at + 1)));
  }
  return out;
}

const text = (html) => String(html).replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, which, ...changes] = process.argv.slice(2);
  const load = (pkg) => import(pathToFileURL(join(ROOT, `packages/${pkg}/src/index.ts`)).href);
  const fixtures = loadFixtures(join(ROOT, "fixtures"));
  const html = changes.includes("--html");
  const edits = changes.filter((c) => c !== "--html");
  try {
    if (what === "overview") {
      const { overviewEntries } = await import("./lib/render-child.mjs");
      const out = (await load("ui")).overview(overviewEntries(fixtures));
      console.log(html || which === "--html" ? out : text(out));
    } else if (what === "ui") {
      const [boundary, testCase] = String(which ?? "").split("/");
      const hit = fixtures.find((f) => f.boundary === boundary && f.testCase === testCase);
      if (!hit) die(`Keine Akte "${which}". Beispiel: 4-ende/standardfall`);
      const out = (await load("ui")).run(applyChanges(hit.claim, edits));
      console.log(html ? out : text(out));
    } else if (["1", "2", "3", "4"].includes(what)) {
      const stage = Number(what);
      const inputs = claimsAt(stage === 1 ? "eingang" : `${stage - 1}-${stage}`, fixtures);
      const hit = inputs.find((f) => f.testCase === String(which ?? "").split("/").at(-1));
      if (!hit) die(`Keinen Testfall "${which}". Es gibt: ${inputs.map((f) => f.testCase).join(", ")}`);
      const input = applyChanges(hit.claim, edits);
      const out = await (await load(`stage${stage}`)).run(structuredClone(input));
      console.log(JSON.stringify({ [`stage${stage}`]: out[`stage${stage}`] ?? null, verlauf: out.trace?.at(-1) ?? null, abbruch: out.error ?? null, stationDanach: out.meta?.currentStage }, null, 2));
    } else die(`"${what ?? ""}" ist weder eine Stage (1 bis 4) noch ui oder overview.`);
  } catch (err) {
    console.error(`✗ ${err?.message ?? err}`);
    process.exit(1);
  }
}
