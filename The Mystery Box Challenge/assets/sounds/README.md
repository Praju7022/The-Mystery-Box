# Audio Assets

The Mystery Box Challenge uses an embedded, zero-latency Web Audio API synthesizer located in `js/ui.js` (`GameAudio` class).
This synthesizer generates all retro-cartoon adventure sound effects dynamically:
- Button clicks & pops
- Jump bounce whistles
- Scene transition swooshes
- Start fanfare chimes
- Golden chest sparkle gleams (pentatonic arpeggios)
- Sound mute/unmute chirps

This ensures 100% offline compatibility with no broken asset paths or CORS issues under `file://` protocol. Custom `.wav` or `.mp3` audio files can be dropped into this directory if desired.
