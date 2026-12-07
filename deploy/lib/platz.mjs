// Läuft im Container einer Gruppe (deploy/platz.sh schickt die Datei per Standardeingabe an node).
// Zeigt für einen Arbeitsplatz: nächster Schritt, Anforderungen, offene Sitzungen, die letzten Wortwechsel.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const want = (process.argv[2] ?? "").toLowerCase();
const turns = Number(process.argv[3]) || 14;
const home = homedir();
const state = (() => {
  try {
    return JSON.parse(readFileSync(join(home, "workspace/.git/bootcamp/state.json"), "utf8"));
  } catch {
    return { desks: [] };
  }
})();
const desk = (state.desks ?? []).find((d) => d.slug === want || (d.persons ?? []).some((p) => p.toLowerCase() === want));
if (!desk) {
  const names = (state.desks ?? []).map((d) => d.persons.join(" & ")).join(", ");
  console.log(names ? `Kein Arbeitsplatz „${want}“. In dieser Gruppe: ${names}` : "Die Gruppe ist noch nicht gestartet.");
  process.exit(1);
}
const dir = join(home, "desks", desk.slug);
const run = (args) => {
  try {
    return execFileSync("node", args, { cwd: dir, env: { ...process.env, BOOTCAMP_DESK: desk.slug }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    return String(e.stdout ?? "") + String(e.stderr ?? "");
  }
};
const cut = (s, n) => (s.length > n ? s.slice(0, n) + " …" : s);

console.log(`━━ ${desk.persons.join(" & ")} · Vorschau-Port ${5173 + desk.id} ━━`);
// Vom nächsten Schritt nur Kopf und Überschriften (STAND, ZUERST, NACHBESSERN, UMSETZEN …), nicht die ganze Anweisung.
const next = run(["scripts/next.mjs"]).split("\n");
console.log(next.filter((l, i) => i < 2 || /^[A-ZÄÖÜ][A-ZÄÖÜ ]{4,}[:.]/.test(l)).map((l) => cut(l, 900)).join("\n"));
console.log("\nAnforderungen:");
console.log(run(["scripts/req.mjs", "list"]).trim() || "  (noch keine)");

try {
  const ps = execFileSync("ps", ["-eo", "etime,args"], { encoding: "utf8" });
  const open = ps.split("\n").filter((l) => l.includes("claude --append-system-prompt") && l.includes(`mit ${desk.persons[0]} `));
  console.log(`\nOffene Claude-Sitzungen: ${open.length}${open.length > 1 ? " (alte Terminal-Tabs schließen lassen)" : ""}`);
} catch {}

const proj = join(home, ".claude/projects", "-home-node-desks-" + desk.slug);
if (!existsSync(proj)) process.exit(0);
// Alle Sitzungen der Person lesen und nach Zeit ordnen: Das Änderungsdatum der Dateien taugt dafür nicht,
// Claude Code schreibt auch in ältere Protokolle noch Verwaltungszeilen.
const files = readdirSync(proj).filter((f) => f.endsWith(".jsonl")).map((f) => join(proj, f));
const out = [];
const push = (ts, text) => out.push({ ts: ts ?? "", text });
const time = (t) => (t ? new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", timeStyle: "medium" }).format(new Date(t)) : "");
for (const f of files) {
  for (const line of readFileSync(f, "utf8").split("\n")) {
    if (!line) continue;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    if (e.isSidechain) continue;
    const c = e.message?.content;
    if (!c) continue;
    const t = time(e.timestamp);
    const ts = e.timestamp;
    if (e.type === "user") {
      const texts = typeof c === "string" ? [c] : c.filter((b) => b.type === "text").map((b) => b.text);
      for (const s of texts) {
        if (/^(Führe `pnpm next`|<task-notification|<local-command-caveat)/.test(s)) continue;
        const cmd = s.match(/<command-name>([^<]+)<\/command-name>/);
        push(ts, `${t} PERSON: ${cmd ? cmd[1] : cut(s.trim(), 300)}`);
      }
      if (Array.isArray(c)) {
        for (const b of c) {
          if (b.type !== "tool_result") continue;
          const s = typeof b.content === "string" ? b.content : JSON.stringify(b.content);
          if (/hook error|blockiert|gesperrt|API Error|usage limit/i.test(s)) push(ts, `${t}   GESPERRT/FEHLER: ${cut(s, 300)}`);
        }
      }
    } else if (e.type === "assistant") {
      for (const b of c) if (b.type === "text" && b.text.trim()) push(ts, `${t} CLAUDE: ${cut(b.text.trim(), 500)}`);
    }
  }
}
console.log(`\nLetzte Wortwechsel (deutsche Zeit):`);
out.sort((a, b) => a.ts.localeCompare(b.ts));
console.log(out.slice(-turns).map((o) => o.text).join("\n") || "  (noch nichts)");
