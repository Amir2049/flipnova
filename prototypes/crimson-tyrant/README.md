# Crimson Tyrant: throwaway prototype

Question: do players start another fight on their own when every fight plays differently?

- `index.html`: the playable file (offline, one file). It uses its own save and never contacts the score server.
- `rush.js` / `rush.css`: 6 powers wrapped around FLIPPO's boss duel, plus the playtest numbers (kept on the device).
- `node build.js [git ref]`: rebuilds `index.html` from the game on `ccr-faa5b0cc-wpmkwy`.
- `node test.js [screenshot folder]`: plays the whole loop with real taps, then bot duels with each power.

Pass: at least 3 of 5 new players start another fight without being asked.
