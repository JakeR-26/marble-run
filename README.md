# Marble Run

Browser race for up to 12 marbles. One static file, no server to run.

Play it at https://jaker-26.github.io/marble-run/

    npm install
    npm run build     # writes dist/index.html
    npm run dev       # http://localhost:5173, rebuilds on reload
    npm test
    node tools/simtrack.ts toybox:toybox 6   # bot-race report for a track
    node tools/checktrack.ts <id> 5             # does a track meet the bar in TRACKS.md?
    node tools/catalog.ts                       # run after adding or changing a track

Put `dist/index.html` on any static host (GitHub Pages, itch.io) or just send people the file.
The live site is the `gh-pages` branch: `npm run deploy` builds the game and pushes it there.
Friends connect browser to browser with WebRTC; free public services (PeerJS, with Nostr relays as fallback) only introduce them.
A few strict networks need a TURN relay: add one to `ICE_SERVERS` in `src/net/config.ts`.
Design and code map: DESIGN.md. Fonts: OFL, see src/ui/fonts.
