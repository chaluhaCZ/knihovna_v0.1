# NOK 2027 — Dorian | Style C

Updated Test 2 with the three approved Dorian animations. The original November fox/octopus hunt remains at [legacy.html](legacy.html) and its marker sheet at [markers.html](markers.html); main is unchanged.

## Phone test

1. Open the existing GitHub Pages site over HTTPS in Safari (iOS) or Chrome (Android). Select **Spustit kameru** and grant camera access.
2. Open [dorian-targets.html](dorian-targets.html) on another device or print it. Scan the new empty portrait for the intended restoration effect. The original hideout illustration is also supported.
3. Observe the animated Style C 3D figure. Tap **Chytit Doriana**. Dorian turns, tips his hat, waves, runs towards the camera, disappears in golden magic and restores the original painted portrait. **Chyceno!** appears within the 5-second sequence.
4. Scan the exact front cover of *Obraz Doriana Graye*, shown on the target sheet. The automatic 7-second 3D returning sequence lifts the book, opens it, moves Dorian's floating painted portrait inside it, sweeps antique pages and gold magic across the view, closes the book and reveals **Vráceno!**.
5. Refresh: the collection should persist, including the restored portrait when scanning the hideout again. Reset using **Resetovat**. Existing Test 2 progress uses the same browser storage key.
6. In **Vyzkoušet bez kamery**, use **Najít Doriana** and **Skenovat knihu** to exercise the same state and animations without live recognition. Demo progress is stored separately so it does not contaminate the camera test.

GitHub Pages: Settings → Pages → Deploy from a branch → test-2 → / (root) → Save. To restore the original published November version select main again. Do not merge this experimental branch until it has been tested on actual iOS and Android devices.

Desktop: run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. Camera access on a different device requires HTTPS.

## Assets & tracking

- `Dorian_Catch_C.glb`: Style C character and the original looping Idle, plus the 5-second skeletal Catch clip. (No need to download the stand-alone hunt GLB twice: this model includes the hunt clip.)
- `Dorian_Return_C.glb`: textured 3D book, hinge, antique pages and portrait with embedded 7-second Return clip. Uses the exact photographed front cover; interior and back are artistic reconstructions.
- `catch-runtime.js`, `return-runtime.js`: camera-space animations; `capture-effect.js`, `return-effect.js`: gold magic and confirmation timing. Models preload before enabling scanning and catch actions. A busy lock prevents duplicate scans and conflicting mixers.
- Original target indices remain: original hideout (0), existing book cover (1), with new empty portrait (2). The new portrait is a reconstruction of the background in the real printed portrait. The restored image uses actual photographed pixels from the book cover.
- In the live camera view, the physical book remains behind its virtual animated copy; no camera-feed inpainting is attempted. The no-camera demo uses a reconstructed tabletop for the lift illusion.
- MindAR 1.2.5 and Three.js 0.152.2 are bundled locally with their upstream MIT license notices. No external CDN or server database is required.
- The original game storage is distinct from this test branch. New animation performance and physical target tracking must still be validated on visitor devices.

For target maintenance, serve the repository locally and open `compile-local.html`.
The original two compiled image entries are unchanged; the compiler adds the empty
portrait as the third entry. This helper is for developer maintenance, not gameplay.
