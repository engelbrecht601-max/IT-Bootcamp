// Die Marke der Gruppe: Name der Versicherung, zwei Farben und ein Ton. Die Gruppe legt sie beim Start
// gemeinsam fest (scripts/start.mjs), sie steht in marke.json an der Wurzel und gilt für Oberfläche und
// Meldeformular ab der ersten Anforderung. So sehen die Gruppen von Anfang an verschieden aus.
// Rot, Gelb und Grün fehlen in der Palette mit Absicht: Sie sind für den Status eines Vorgangs reserviert.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const BRAND_FILE = "marke.json";

export const PALETTE = [
  { name: "Nachtblau", hex: "#1b2a49" },
  { name: "Petrol", hex: "#0b6e7f" },
  { name: "Violett", hex: "#5b3b8c" },
  { name: "Pflaume", hex: "#7a2e5c" },
  { name: "Graphit", hex: "#2f3437" },
  { name: "Himmelblau", hex: "#2f7fd1" },
  { name: "Türkis", hex: "#12a5a0" },
  { name: "Flieder", hex: "#9b7fd4" },
  { name: "Sand", hex: "#c9b8a0" },
  { name: "Rosé", hex: "#d98fb0" },
];

export const TONES = [
  { name: "sachlich", hint: "ruhig und genau, wie ein Behördenbrief ohne Amtsdeutsch" },
  { name: "herzlich", hint: "freundlich und zugewandt, wie eine gute Kundenberaterin" },
  { name: "knapp", hint: "kurz und direkt, kein Wort zu viel" },
];

/** Wahl aus einer Liste: Nummer (1-basiert) oder Name, sonst der Eintrag an `fallback`. */
export function pick(list, answer, fallback = 0) {
  const text = String(answer ?? "").trim().toLowerCase();
  const n = Number(text);
  if (Number.isInteger(n) && list[n - 1]) return list[n - 1];
  return list.find((e) => e.name.toLowerCase() === text) ?? list[fallback];
}

/** Baut die Marke aus den Antworten der Gruppe. Fehlt etwas, greift ein Vorschlag, der je Gruppe anders ist. */
export function makeBrand({ name, color, accent, tone } = {}, group) {
  const g = Number(group) || 0;
  const clean = String(name ?? "").replace(/[<>"&]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
  const main = pick(PALETTE, color, g % 5);
  let second = pick(PALETTE, accent, 5 + (g % 5));
  if (second.hex === main.hex) second = PALETTE[(PALETTE.indexOf(main) + 5) % PALETTE.length];
  return {
    name: clean || `Versicherung Gruppe ${g || "?"}`,
    color: main,
    accent: second,
    tone: pick(TONES, tone, g % TONES.length).name,
  };
}

export function readBrand(root) {
  const file = join(root, BRAND_FILE);
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

export function writeBrand(brand, root) {
  writeFileSync(join(root, BRAND_FILE), JSON.stringify(brand, null, 2) + "\n");
}

/** Ein Satz für Anweisungen an Claude. */
export function brandLine(brand) {
  if (!brand) return "Eine Marke hat die Gruppe noch nicht festgelegt (marke.json fehlt).";
  return `Die Marke eurer Gruppe (marke.json): „${brand.name}“, Hauptfarbe ${brand.color.name} ${brand.color.hex}, zweite Farbe ${brand.accent.name} ${brand.accent.hex}, Ton ${brand.tone}.`;
}
