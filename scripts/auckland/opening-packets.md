# Survey packets for GitHub Pages

The checked-in guide, motorway stations and Harbour Bridge lighting are the source files. The Pages viewer has compact network copies under `Auckland-data/packed/`. These expand to the same bytes as the scripts in `Auckland-data/`, including the spelling and order of all map labels and all four channels on each bridge vertex. The local, offline and ordinary static readers keep using their original data.

After editing `Auckland-data/guide.js`, `freeways.js` or `iron.js`, check the existing copies with `node test/startup-packets.mjs`. If the data changed, refresh them with `node scripts/auckland/pack-opening.mjs` and rerun the test. Check in the updated scripts, matching packet files and `src/auckland/packet-data.js` together. No build or publishing hook is needed. A packed file can be removed from the current set when the manifest no longer references it.

A packet URL includes the SHA-256 hash of its complete compressed bytes. The reader checks transfer length and digest before decompressing. A stale, missing or incomplete packet takes the ordinary survey retry path, subject to the same rate limits. A browser using a previous manifest can still fetch that version while the file is available. The test above compares every decoded byte to the current source and detects a missed refresh before publication.
