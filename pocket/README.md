# Pocket — AI bass player (v1 prototype)

A browser bass player that follows a live drummer.

- **Run:** open `index.html` in Chrome or Edge. Connect a MIDI kit (Roland TD-27 via USB) with **Connect kit**, or use the on-screen pads / demo drummer.
- **Cues:** a tom fill on beats 3–4 moves to the next section; two bars of silence makes the bass lay out; playing harder/busier makes the bass busier.
- **Engine:** click and bass share one audio clock (lookahead scheduler on a 16th grid), so the bass never drifts from the click. Grooves are pattern + chord-progression tables per style (`STYLES` in `index.html`).

Next steps: real bass samples, more grooves per style, an ML model that writes variations, and kick-drum locking.
