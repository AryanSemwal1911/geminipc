# Gemini PC

An offline-first PC hardware catalogue, PC builder and gaming benchmark research workspace. No Gemini API or AI key is needed for the core product.

## How data works
1. Refresh public source data while online.
2. Save downloaded JSON snapshots under `data/raw/`.
3. Deploy those files with the frontend.
4. The bundled catalogue and builder work locally; internet is needed only to refresh data or visit source links.

Run a refresh with `npm run sync:data`. GitHub Actions also refreshes weekly and can be triggered manually. A failed source does not overwrite its previous successful snapshot.

## Sources
- TechPowerUp hardware database: https://www.techpowerup.com/database-licensing/
  - Its documented no-key API provides a curated subset described for academic/research use. Check current terms before commercial redistribution; broader access may require a license.
  - GPU: `https://www.techpowerup.com/gpu-specs/api/v1/cards`
  - CPU: `https://www.techpowerup.com/cpu-specs/api/v1/processors`
- AMD CPUs: https://www.amd.com/en/products/specifications/processors.html
- AMD GPUs: https://www.amd.com/en/products/specifications/graphics.html
- NVIDIA GPUs: https://www.nvidia.com/en-us/geforce/graphics-cards/compare/
- Intel processors: https://www.intel.com/content/www/us/en/products/details/processors/core-ultra.html
- Steam featured categories: https://store.steampowered.com/api/featuredcategories/?cc=us&l=en

## FPS integrity
Steam is a game-discovery source, not an FPS source. Specs cannot establish FPS. Only add measured records to `data/benchmarks.json` with exact GPU (including laptop GPU power limit), CPU, game version, resolution, preset, RT/upscaling/frame-generation state, average FPS, 1% low, source URL, date, driver and methodology. Never invent FPS values or derive them from a generic score.

## Important limitations
- The current hardware list in the UI is still a curated starter list; raw snapshots are downloaded separately and need mapping into the UI catalogue.
- Compatibility checks are preliminary, not a complete part-fit guarantee.
- Publicly reachable does not mean public domain. Preserve attribution and follow each source's license.
- The site does not require Gemini, a database server or a runtime AI API.
