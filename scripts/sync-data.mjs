import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const sources = [
  {
    id: "techpowerup-gpu",
    url: "https://www.techpowerup.com/gpu-specs/api/v1/cards",
    file: "data/raw/techpowerup-gpu.json",
    kind: "hardware"
  },
  {
    id: "techpowerup-cpu",
    url: "https://www.techpowerup.com/cpu-specs/api/v1/processors",
    file: "data/raw/techpowerup-cpu.json",
    kind: "hardware"
  },
  {
    id: "steam-featured",
    url: "https://store.steampowered.com/api/featuredcategories/?cc=us&l=en",
    file: "data/raw/steam-featured.json",
    kind: "games"
  }
];

const manifest = {
  generatedAt: new Date().toISOString(),
  mode: "downloaded-snapshot",
  note: "These are source snapshots. Preserve source attribution and terms. Store popularity is not an FPS benchmark.",
  sources: []
};

await mkdir("data/raw", { recursive: true });

for (const source of sources) {
  try {
    const response = await fetch(source.url, {
      headers: { "User-Agent": "GeminiPC-DataSync/1.0 (personal hardware research project)", "Accept": "application/json" },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const payload = await response.json();
    const serialized = JSON.stringify(payload, null, 2) + "\n";
    await mkdir(dirname(source.file), { recursive: true });
    await writeFile(source.file, serialized);
    manifest.sources.push({
      id: source.id,
      url: source.url,
      file: source.file,
      kind: source.kind,
      fetchedAt: new Date().toISOString(),
      bytes: Buffer.byteLength(serialized),
      status: "updated"
    });
    console.log("Updated " + source.file);
  } catch (error) {
    manifest.sources.push({
      id: source.id,
      url: source.url,
      file: source.file,
      kind: source.kind,
      status: "failed",
      error: error.message
    });
    console.error("Could not update " + source.id + ": " + error.message);
  }
}

await writeFile("data/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
const failures = manifest.sources.filter(item => item.status !== "updated");
if (failures.length === sources.length) {
  throw new Error("All data sources failed. Existing downloaded snapshots were left untouched.");
}
if (failures.length) {
  console.warn(failures.length + " source(s) could not be refreshed; inspect data/manifest.json.");
}
