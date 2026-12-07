// Läuft im Container einer Gruppe (deploy/usage.sh schickt die Datei per Standardeingabe an node).
// Liest alle Sitzungsprotokolle des Tages und gibt je (Platz, Art, Agent, Modell, Stunde UTC) die Token-Summen als JSON aus.
const DAY = process.argv[2] ?? new Date().toISOString().slice(0, 10);
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const root = join(process.env.HOME, ".claude/projects");
const files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); const s = statSync(p); if (s.isDirectory()) walk(p); else if (n.endsWith(".jsonl")) files.push(p); } };
walk(root);
const seen = new Map(); // message.id -> Zeile (letzte gewinnt: Streaming schreibt dieselbe Nachricht mehrfach)
const sessions = new Set(); const prompts = {};
for (const f of files) {
  const rel = f.slice(root.length + 1);
  const proj = rel.split("/")[0];
  const desk = proj.startsWith("-home-node-desks-") ? proj.slice(17) : proj;
  const sub = rel.includes("/subagents/");
  let agent = "";
  if (sub) { try { agent = JSON.parse(readFileSync(f.replace(/\.jsonl$/, ".meta.json"), "utf8")).agentType ?? ""; } catch {} }
  for (const line of readFileSync(f, "utf8").split("\n")) {
    if (!line) continue; let e; try { e = JSON.parse(line); } catch { continue; }
    if (!(e.timestamp ?? "").startsWith(DAY)) continue;
    if (e.type === "user" && !sub && !e.isSidechain && typeof e.message?.content === "string" && !e.isMeta) prompts[desk] = (prompts[desk] ?? 0) + 1;
    const u = e.message?.usage; if (e.type !== "assistant" || !u) continue;
    sessions.add(desk + "|" + e.sessionId);
    seen.set(e.message.id ?? e.uuid, { desk, kind: sub || e.isSidechain ? "sub" : "main", agent, model: e.message.model, hour: e.timestamp.slice(11, 13),
      in: u.input_tokens ?? 0, out: u.output_tokens ?? 0, cw: u.cache_creation_input_tokens ?? 0, cr: u.cache_read_input_tokens ?? 0,
      cw1h: u.cache_creation?.ephemeral_1h_input_tokens ?? 0 });
  }
}
const agg = {};
for (const r of seen.values()) { const k = [r.desk, r.kind, r.agent, r.model, r.hour].join("|"); const a = (agg[k] ??= { n: 0, in: 0, out: 0, cw: 0, cr: 0, cw1h: 0 }); a.n++; for (const x of ["in", "out", "cw", "cr", "cw1h"]) a[x] += r[x]; }
const sess = {}; for (const s of sessions) { const d = s.split("|")[0]; sess[d] = (sess[d] ?? 0) + 1; }
console.log(JSON.stringify({ group: process.env.BOOTCAMP_GROUP, files: files.length, agg, sess, prompts }));
