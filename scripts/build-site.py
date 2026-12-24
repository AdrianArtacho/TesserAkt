"""Package only the presentation; never initialise or publish device submodules."""
from pathlib import Path
import json
import shutil
import subprocess

ROOT = Path(__file__).resolve().parent.parent
PORTAL_STYLE = """
:root{color-scheme:dark;--muted:#a5acba;--line:#353d4c}
*{box-sizing:border-box}
body{margin:0;background:#10131b;color:#f0f2f7;font:16px Arial,Helvetica,sans-serif}
.instrument{padding:16px;max-width:680px;margin:auto}
header{display:flex;justify-content:space-between;align-items:center;gap:8px}
h1{white-space:nowrap;font-size:18px;letter-spacing:-.03em;margin:0}
h1 span{font:16px monospace;color:#d5ff5f}
header>span{text-align:right;font:11px monospace;color:var(--muted)}
.intro{font-size:14px;line-height:1.4;margin:6px 0 0;color:#c5cad6}
canvas{display:block;width:100%;height:202px;touch-action:pan-y}
button{color:inherit;cursor:pointer;background:transparent;font:14px Arial,sans-serif}
button:hover{background:#ffffff0c}
button:focus-visible{outline:2px solid #d5ff5f;outline-offset:2px}
button:disabled{opacity:.5;cursor:default}
.layer-controls{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--line);border-left:1px solid var(--line)}
.layer-controls button{text-align:left;color:#c5cad6;border:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-height:50px;padding:8px 12px}
.layer-controls button:nth-child(1){--layer:#d5ff5f}
.layer-controls button:nth-child(2){--layer:#63d8ff}
.layer-controls button:nth-child(3){--layer:#bb9bff}
.layer-controls button:nth-child(4){--layer:#ff9e6b}
.layer-controls button[aria-pressed=true]{color:var(--layer);background:#ffffff08;box-shadow:inset 3px 0 var(--layer)}
.scene-caption{margin-top:14px;min-height:88px}
.scene-caption strong{font-size:15px;font-weight:600;color:#d5ff5f}
.scene-caption p{font-size:14px;line-height:1.4;color:#c5cad6;margin:5px 0 0}
@media(max-width:350px){.instrument{padding:12px}canvas{height:183px}.scene-caption{min-height:105px}header>span{font-size:10px}.layer-controls button{padding:8px}}
@media(min-width:570px){.layer-controls{grid-template-columns:repeat(4,1fr)}canvas{height:270px}.scene-caption{min-height:64px}}
"""
def main():
    scene = (ROOT/'site/scene.js').read_text()
    key = (ROOT/'site/layer-key.css').read_text()
    preview = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tesserakt 2.0 — interactive illustration</title><style>{PORTAL_STYLE}{key}</style></head>
<body><main class="instrument" data-instrument><header><h1>TESSERAKT <span>2.0</span></h1><span>SILENT ILLUSTRATION</span></header>
<p class="intro">A Max for Live library for transforming MIDI as you play.</p>
<canvas role="img" aria-label="Tesserakt represents operators as edges, bridges as arrows from an IMU to MIDI and from MIDI to OSC, morphisms as rotations through the fourth dimension and agents as branching pulses."></canvas>
<div class="layer-controls" role="group" aria-label="Explore a layer"><button data-layer="0" type="button" aria-pressed="true"><span>01</span>Operators</button><button data-layer="1" type="button" aria-pressed="false"><span>02</span>Bridges</button><button data-layer="2" type="button" aria-pressed="false"><span>03</span>Morphisms</button><button data-layer="3" type="button" aria-pressed="false"><span>04</span>Agents</button></div>
<div class="scene-caption" aria-live="polite" aria-atomic="true"><strong data-layer-title></strong><p data-layer-description></p></div>
<noscript><p>Operators change notes. Bridges convert data to and from MIDI. Morphisms reshape patterns. Agents cue events.</p></noscript></main><script>{scene}</script></body></html>
'''
    (ROOT/'portal/index.html').write_text(preview)
    out = ROOT/'_site'
    if out.exists(): shutil.rmtree(out)
    out.mkdir()
    for folder in ('site','portal'):
        shutil.copytree(ROOT/folder, out/folder, ignore=shutil.ignore_patterns('README.md'))
    (out/'index.html').write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=./site/"><title>Tesserakt 2.0</title></head><body><a href="./site/">Open Tesserakt 2.0</a></body></html>\n')
    (out/'.nojekyll').touch()
    sha = subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    (out/'version.json').write_text(json.dumps({'commit':sha})+'\n')
    print('Built _site/: site, self-contained portal preview, root redirect and version stamp.')

if __name__ == '__main__': main()
