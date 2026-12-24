# Tesserakt 2.0 · PORTAL presentation

This folder implements [MUK-Labs/PORTAL's version 1 contract](https://github.com/MUK-Labs/PORTAL/blob/main/docs/PROJECTS.md).

- `metadata.json` owns the title, description, credits, links and thumbnail path.
- `preview.svg` is a static view of the edges, rotation and pulses. The external connections appear when a visitor selects Bridges.
- `index.html` is a self-contained, silent interactive tesseract projection. Edges represent operators. Bridges connect vertices to an IMU input and an OSC output. A rotation in the XW plane represents a morphism, and branching pulses represent cues from agents.
- The full presentation is at `../site/`.

The iframe needs only `sandbox="allow-scripts"`. It uses inline CSS and classic JavaScript; no fetches, imports, storage, audio or hardware permissions. It emits `prl:ready` and `prl:resize` with the supplied token and accepts visibility messages only from its parent with a matching nonempty token. PORTAL controls motion in the embed. Reduced motion, background tabs and offscreen content pause animation. On the full site the canvas itself toggles motion with a click, tap, Enter or Space. The four layer buttons work while paused. Select Morphisms again to advance the rotation or Agents to cue a new pulse.

The illustration and full site share `site/scene.js` and `site/layer-key.css`. After changing either file or the template in `scripts/build-site.py`, run `python scripts/build-site.py` and commit the regenerated `portal/index.html` alongside the source. The build copies both `site/` and `portal/` to `_site/`, without checking out any device submodules.

Register only this pointer in the central portal:

```json
{
  "id": "tesserakt",
  "manifest": "https://adrianartacho.github.io/TesserAkt/portal/metadata.json"
}
```

GitHub Pages must publish the Actions artifact. In repository Settings → Pages → Source, choose GitHub Actions. The workflow does not change repository visibility or Pages settings. Project content remains here; the central registry does not duplicate descriptions or credits.
