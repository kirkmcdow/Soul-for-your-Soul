# Pocket roadmap

## Now: v1 (testing)
Bass that listens and responds: follows the click, the drummer's dynamics, fills (move to the next section) and silence (lay out). Inputs: TD-27 over MIDI, a microphone (tabletop), on-screen pads.

## Built: learn a song from its file
Drop in an MP4/MP3/WAV: Pocket finds tempo, key, a chord per bar (or half bar) and a first guess at sections. You fix the chart (mark sections by ear while it plays, retype chords), save it to the song list, and build ordered set lists. Songs sync through the claude.ai account.

## Next: knows the song, still moves with the band
**Goal:** Pocket knows the song being played (its chart: key, tempo, sections, chord changes), so it knows what normally comes next. When the band changes the plan live, it goes with them instead of playing the chart blindly.

Example: the band doubles the chorus to make room for a solo. Pocket stays on the chorus changes; it doesn't jump to the verse on top of the band.

**Pieces**
- **Song library.** Each song is a chart: sections in order, bars per section, chords per bar, key, tempo, groove style. Pick a song or a setlist before starting.
- **Expected vs. actual.** The chart is the default path. Live cues can override it:
  - repeat this section (e.g. doubled chorus for a solo),
  - skip ahead or go back (e.g. straight to the outro),
  - extend or vamp (keep going until cued out).
- **How it knows:**
  1. **Drummer cues** (first, most reliable). Different gestures mean different things, e.g. a normal fill = follow the chart; a fill ending on a specific pad or a crash pattern = repeat; a dedicated TD-27 pad or footswitch = "next" / "again" / "outro".
  2. **Listening to the band** (later). Recognize the chords the band is playing from the room mic or instrument inputs, and match them against the chart to work out where everyone actually is. If the band is still on the chorus changes, stay on the chorus.
  3. **Bandleader control** (fallback). Tap a section on screen, or a phone/foot controller, to call the next section.
- **Confidence.** When the cue is unclear, hold the current section's changes (repeating is safer than clashing), then lock onto the new section within a bar once it's clear.

## Ultimate goal: a listening member of the band
No pads, buttons or special gestures. Pocket takes every cue purely by listening, the way a human bass player does: the drummer's fills and dynamics, the band's chords, the singer's phrasing, a soloist stretching out. It hears that the band is doubling the chorus and stays with them.

The drummer cues and on-screen controls above are a stepping stone, a reliable way to play together while the listening gets good enough to replace them.

## Beyond bass: the rest of the band
**Why:** the band is a drummer, a singer and a guitarist who plays a little. Pocket fills the missing chairs.

One shared listening "brain" tracks where the song is, the intensity and what's next. Each AI instrument is a player on top of it, so they all agree with each other.

**Order:**
1. **Bass:** the most needed.
2. **Rhythm guitar:** supports the live guitarist, filling out the sound without stepping on his parts.
3. **Keys.**

The band's own singer and guitarist are part of what Pocket listens to: their phrasing and changes are cues too.

## Later
- Real recorded bass sounds (sampled bass) in place of the synthesized voice.
- More grooves per style, and AI-written variations in a chosen style.
- Locking to the kick drum pattern.
