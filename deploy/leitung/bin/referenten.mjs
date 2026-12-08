// Anmeldeliste des Leitungsterminals: wer sich mit Namen gemeldet hat. Höchstens `max` verschiedene Personen;
// wer schon auf der Liste steht, kommt immer wieder hinein (zweites Terminal, neuer Tag).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function cleanName(name) {
  return String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
}

/** Ein Name aus Buchstaben, höchstens mit zweitem Namen oder Anfangsbuchstaben: "Anna", "Anna Lena", "Jan B." */
const NAME = /^\p{L}[\p{L}'-]*(?: \p{L}[\p{L}'-]*\.?)?$/u;

export function nameProblem(name) {
  const n = cleanName(name);
  if (!n) return "Bitte gib deinen Namen ein.";
  if (!NAME.test(n)) return "Bitte nur deinen Vornamen, zum Beispiel „Anna“ oder „Jan B.“.";
  return null;
}

const same = (a, b) => a.localeCompare(b, "de", { sensitivity: "base" }) === 0;

/**
 * Trägt eine Person ein. Gibt { list, name, known } zurück oder { refused } mit einer Meldung.
 * Schreibweise der ersten Anmeldung bleibt ("anna" findet "Anna").
 */
export function register(list, name, max = 3) {
  const n = cleanName(name);
  const known = list.find((p) => same(p, n));
  if (known) return { list, name: known, known: true };
  if (list.length >= max) {
    return { refused: `Im Leitungsterminal sind schon ${max} Personen angemeldet: ${list.join(", ")}. Nimm einen dieser Namen oder leere die Liste mit: start --neu` };
  }
  return { list: [...list, n], name: n, known: false };
}

export function readList(file) {
  if (!existsSync(file)) return [];
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(data) ? data.map(cleanName).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function writeList(file, list) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(list, null, 2) + "\n");
  renameSync(tmp, file);
}
