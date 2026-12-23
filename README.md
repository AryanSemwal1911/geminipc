# Gemini PC

A single-page PC builder that automatically produces a gaming FPS forecast after component selection. No Gemini API, database server or runtime benchmark backend is required.

## Product flow
1. Select CPU, GPU, RAM, motherboard, PSU, storage and cooler.
2. Review preliminary socket, memory and power checks.
3. See the game FPS forecast update automatically for the selected GPU.
4. Search the bundled library of 16,811 games, including recent releases and classic titles.

## Bundled FPS dataset
The app includes a predefined local snapshot from **PCGameBenchmarks**, distributed under **CC BY 4.0**:
- 16,811 game records in `data/fps-games-01.json` through `data/fps-games-09.json`
- 1,381 GPU performance scores in `data/fps-gpus.json`
- Dataset metadata and attribution in `data/fps-dataset-meta.json`
- Snapshot date: 1 December 2026
- Upstream: https://github.com/emilioagustin83/pc-game-fps-dataset
- Website: https://pcgamebenchmarks.com
- License: https://creativecommons.org/licenses/by/4.0/

The upstream CSV includes estimated **1080p High** average FPS for 12 reference GPUs. The app interpolates against those reference GPU results using the GPU G3D scores in the same dataset. 720p, 1440p/2K, 4K and Low/Medium presets are modelled extrapolations from the 1080p High baseline, not direct measurements for every hardware/configuration. Typical source-model error is around 30%, and can be higher for integrated graphics.

## Ray tracing and upscaling
The bundled dataset does **not** contain per-game ray tracing or DLSS/FSR/XeSS measurements. The controls are present, but selecting one of those modes returns an unavailable-data message rather than reusing native FPS or inventing a number. Add a separately licensed, source-linked dataset of exact game/GPU/mode combinations before displaying those results.

## Important limitations
- FPS is a source-based GPU-led estimate, not a guaranteed result or a direct benchmark of the complete selected PC.
- The source model does not fully model the selected CPU, RAM speed/capacity, laptop GPU power limit, thermals, drivers, game patch or scene. These can materially change real performance.
- The source does not provide a 720p baseline; 720p is extrapolated.
- RT/upscaling results are not included in this dataset.
- The bundled game/GPU data is static and works offline after it is cached by the service worker. Updating it means replacing the dataset files with a newer properly attributed release.
- Compatibility checks are preliminary; verify exact motherboard BIOS, physical fit, PSU connectors and manufacturer specifications before purchase.

## Data schema
Each game row is a compact array:
`[name, releaseYear, SteamAppId, minGpuG3D, recGpuG3D, fps1080pHighByReferenceGpu, sourceUrl, engineFpsCap]`.
GPU scores are stored as `{name, type, g3d, sourceUrl}`.

The site intentionally does not claim that the modelled presets/resolutions or RT/upscaling combinations are direct measurements.
