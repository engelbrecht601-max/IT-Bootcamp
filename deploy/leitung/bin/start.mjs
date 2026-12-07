#!/usr/bin/env node
// Einstieg ins Leitungsterminal. Läuft von selbst in jedem neuen Terminal (deploy/leitung-entrypoint.sh).
//   start          Namen angeben, dann öffnet sich Claude Code mit der Anleitung für die Leitung
//   start --neu    Anmeldeliste leeren (wenn andere Referenten übernehmen)
//   start --wer    zeigt, wer angemeldet ist
// Der Name steht danach in jedem protokollierten Befehl (log/befehle-<Datum>.log).
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { nameProblem, readList, register, writeList } from "./referenten.mjs";

const DESK = join(dirname(fileURLToPath(import.meta.url)), "..");
const LIST = join(DESK, "log", "referenten.json");
const MAX = Number(process.env.LEITUNG_MAX) || 3;
const bold = (s) => `\x1b[1m${s}\x1b[0m`;
const say = (s = "") => console.log(s);
const berlin = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "medium" }).format(new Date());

function log(line) {
  mkdirSync(join(DESK, "log"), { recursive: true });
  appendFileSync(join(DESK, "log", `befehle-${berlin().slice(0, 10)}.log`), `${berlin()}\t${line}\n`);
}

const arg = process.argv[2];
if (arg === "--wer") {
  const list = readList(LIST);
  say(list.length ? `Angemeldet (${list.length} von ${MAX}): ${list.join(", ")}` : "Noch niemand angemeldet.");
  process.exit(0);
}
if (arg === "--neu") {
  writeList(LIST, []);
  log("-\tAnmeldeliste geleert");
  say("✓ Anmeldeliste geleert.");
  process.exit(0);
}

say(`\n${bold("Leitungsterminal")} · von hier steuerst du den ganzen Workshop-Server.`);
const known = readList(LIST);
if (known.length) say(`Schon angemeldet (${known.length} von ${MAX}): ${known.join(", ")}`);

let name = process.env.LEITUNG_NAME;
if (name) {
  // Vorgabe aus der Umgebung, zum Beispiel für Tests: Sie durchläuft dieselbe Prüfung wie eine Eingabe.
  const res = nameProblem(name) ? { refused: nameProblem(name) } : register(readList(LIST), name, MAX);
  if (res.refused) {
    say(res.refused);
    process.exit(1);
  }
  if (!res.known) writeList(LIST, res.list);
  name = res.name;
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  for (;;) {
    const answer = await rl.question("Dein Vorname: ").catch(() => null);
    if (answer === null) process.exit(0);
    const problem = nameProblem(answer);
    if (problem) {
      say(problem);
      continue;
    }
    // Erst jetzt lesen: In einem anderen Terminal kann sich inzwischen jemand angemeldet haben.
    const res = register(readList(LIST), answer, MAX);
    if (res.refused) {
      say(res.refused);
      continue;
    }
    if (!res.known) writeList(LIST, res.list);
    name = res.name;
    break;
  }
  rl.close();
}
log(`${name}\tangemeldet`);

const prompt =
  `Du arbeitest mit ${name}. ${name} gehört zur Workshop-Leitung und darf alles, was in CLAUDE.md steht. ` +
  `Sprich ${name} mit Namen und mit „du“ an.`;

for (;;) {
  say(`\n${bold(name)}, schreib einfach, was du wissen oder tun willst. Kurzbefehle: ${bold("/status")}, ${bold("/wer <Name>")}, ${bold("/links")}, ${bold("/nachricht")}, ${bold("/galerie")}, ${bold("/sichern")}, ${bold("/tokens")}\n`);
  const res = spawnSync("claude", ["--append-system-prompt", prompt], {
    stdio: "inherit",
    cwd: DESK,
    env: {
      ...process.env,
      LEITUNG_NAME: name,
      CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: "false",
      CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY: "1",
    },
  });
  if (res.error) {
    say(`Claude ließ sich nicht starten: ${res.error.message}`);
    process.exit(1);
  }
  const again = spawnSync("bash", ["-c", 'read -r -p "Sitzung beendet. Enter = weiter, x = Terminal verlassen: " a; echo "$a"'], { stdio: ["inherit", "pipe", "inherit"], encoding: "utf8" });
  if (/^x/i.test((again.stdout ?? "").trim())) break;
}
