# Strongholds · Practice Field

`index.html` is the current game: one self-contained file, no other files needed.

## Build 8 (2026-12-02): merge of two lines of work

| Came from ChatGPT build 7c | Came from Claude build 12 |
|---|---|
| Stacks of up to three troops, Join Stack and Move All | Random balanced and mirrored battlefields, map numbers, field report |
| Surround bonus and chance-based damage | Terrain cover (stronghold, hill, woods, river), merged into percentages |
| Artillery return fire (one defensive shot per enemy turn) | Autosave and resume, End Turn confirmation, undo |
| Soldier tokens, stronghold art, bridges, painted classic field, impact effects | Synthesized sound with volume and ambience |
| On-map orders bar | Wide and tall fields that follow the screen, full-screen sideways layout |
| | Last-seen markers, move animation, hills and woods affecting sight |

### How conflicts were settled
- **Combat:** percentages for every cover source (stronghold 30%, hill 20%, woods 20%, river 20%, capped at 50%), plus 7c's surround bonus and chance rounding. Stronghold cover does not apply against artillery; hill cover does not apply to an attacker on a hill; river cover does not apply at a crossing.
- **Front unit:** an attack on a stack hits its front unit (infantry, then cavalry, then artillery, most wounded first).
- **Computer opponent:** one garrison troop per stronghold; the rest march out. Without this, recruits that appear inside strongholds sat there and battles never ended.
- **Sideways screens:** Claude's full-screen layout replaced 7c's "Controls" button layout.
- **Not carried over:** 7c's Charge order. Its code was present but nothing in the interface started it.

### Sideways full screen (build 8, later the same day)
- The page declares `viewport-fit=cover` and the `claude:viewport-fit-sides` setting, so on phones with a notch the field runs edge to edge under the side system bars. Bands, controls and the on-map HUD keep a gutter of at least 16px or the safe-area inset, whichever is larger.
- In the sideways layout the map is pinned to the whole screen (`position:fixed; inset:0`, as in 7c), so it also covers the page's own padding strips at the top and bottom. Controls keep clear of the notch and status bar with the safe-area insets.
- On touch devices that allow it, the first tap while sideways switches the browser to full screen; turning upright leaves it and re-arms it. Phones that refuse (iPhone Safari) are unaffected.

## Archive
- `archive/Strongholds-Practice-Field_7c.html`: the ChatGPT build as received.
- `archive/Strongholds-Practice-Field_claude-pre-merge.html`: Claude build 12 just before the merge.
