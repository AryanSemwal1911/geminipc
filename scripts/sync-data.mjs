import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const sources = [
  { id: "techpowerup-gpu", url: "https://www.techpowerup.com/gpu-specs/api/v1/cards", file: "data/raw/techpowerup-gpu.json", kind: "hardware" },
  { id: "techpowerup-cpu", url: "https://www.techpowerup.com/cpu-specs/api/v1/processors", file: "data/raw/techpowerup-cpu.json", kind: "hardware" },
  { id: "steam-featured", url: "https://store.steampowered.com/api/featuredcategories/?cc=us&l=en", file: "data/raw/steam-featured.json", kind: "games" }
];

function findRows(value, depth = 0) {
  if (Array.isArray(value)) return value.filter(x => x && typeof x === "object" && !Array.isArray(x));
  if (!value || typeof value !== "object" || depth > 6) return [];
  for (const key of ["data", "results", "items", "cards", "processors", "products", "records"]) {
    const rows = findRows(value[key], depth + 1);
    if (rows.length) return rows;
  }
  for (const nested of Object.values(value)) {
    const rows = findRows(nested, depth + 1);
    if (rows.length) return rows;
  }
  return [];
}

function field(row, aliases) {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    const match = entries.find(([key]) => key.toLowerCase().replace(/[^a-z0-9]/g, "") === alias);
    if (match && match[1] !== null && match[1] !== undefined && match[1] !== "") return match[1];
  }
  return null;
}

function normalizeRows(rows, type, sourceUrl) {
  return rows.map((row, index) => {
    const name = field(row, ["name", "model", "productname", "cardname", "processorname", "gpuname", "title"]);
    if (!name) return null;
    return {
      id: type.toLowerCase() + "-" + String(field(row, ["id", "slug"]) ?? index).replace(/[^a-z0-9_-]/gi, "-"),
      name: String(name),
      type,
      vendor: field(row, ["manufacturer", "vendor", "brand"]),
      architecture: field(row, ["architecture", "codename", "chip"]),
      memory: field(row, ["memorysize", "memory", "vram", "memorytype"]),
      socket: field(row, ["socket", "cpusocket", "package"]),
      power: field(row, ["tdp", "power", "boardpower", "thermaldesignpower"]),
      cores: field(row, ["cores", "corecount", "shaders", "cudacores"]),
      threads: field(row, ["threads", "threadcount"]),
      releaseDate: field(row, ["releasedate", "launchdate", "date"]),
      source: "TechPowerUp",
      sourceUrl,
      lastVerified: new Date().toISOString()
    };
  }).filter(Boolean);
}

const manifest = {
  generatedAt: new Date().toISOString(),
  mode: "downloaded-snapshot",
  note: "Source snapshots are cached locally. Store popularity is not an FPS benchmark.",
  sources: []
};
const normalized = [];
await mkdir("data/raw", { recursive: true });

for (const source of sources) {
  try {
    const response = await fetch(source.url, {
      headers: { "User-Agent": "GeminiPC-DataSync/1.0", "Accept": "application/json" },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const payload = await response.json();
    const serialized = JSON.stringify(payload, null, 2) + "\n";
    await mkdir(dirname(source.file), { recursive: true });
    await writeFile(source.file, serialized);
    if (source.id.startsWith("techpowerup-")) {
      const type = source.id.endsWith("-gpu") ? "GPU" : "CPU";
      normalized.push(...normalizeRows(findRows(payload), type, source.url));
    }
    manifest.sources.push({ id: source.id, url: source.url, file: source.file, kind: source.kind, fetchedAt: new Date().toISOString(), bytes: Buffer.byteLength(serialized), status: "updated" });
    console.log("Updated " + source.file);
  } catch (error) {
    manifest.sources.push({ id: source.id, url: source.url, file: source.file, kind: source.kind, status: "failed", error: error.message });
    console.error("Could not update " + source.id + ": " + error.message);
  }
}

await writeFile("data/catalogue.json", JSON.stringify({
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  source: "TechPowerUp public curated API snapshots",
  records: normalized
}, null, 2) + "\n");
await writeFile("data/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
if (manifest.sources.every(item => item.status !== "updated")) {
  throw new Error("All sources failed. Existing source files were not overwritten.");
}
if (manifest.sources.some(item => item.status !== "updated")) {
  console.warn("Some sources failed; inspect data/manifest.json.");
}