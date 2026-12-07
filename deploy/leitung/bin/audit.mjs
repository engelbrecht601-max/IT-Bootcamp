#!/usr/bin/env node
// PreToolUse-Hook des Leitungsterminals: schreibt jeden Shell-Befehl mit Uhrzeit und Namen ins Protokoll
// (log/befehle-<Datum>.log, deutsche Zeit). Blockiert nie; ein Fehler beim Schreiben hält nichts auf.
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DESK = join(dirname(fileURLToPath(import.meta.url)), "..");
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  try {
    const event = JSON.parse(raw || "{}");
    const command = event.tool_input?.command;
    if (event.tool_name === "Bash" && command) {
      const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "medium" }).format(new Date());
      mkdirSync(join(DESK, "log"), { recursive: true });
      const line = String(command).replace(/\s*\n\s*/g, " ⏎ ").slice(0, 2000);
      appendFileSync(join(DESK, "log", `befehle-${now.slice(0, 10)}.log`), `${now}\t${process.env.LEITUNG_NAME ?? "?"}\t${line}\n`);
    }
  } catch {
    // Protokoll ist Beiwerk
  }
  process.exit(0);
});
