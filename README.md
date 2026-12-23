# NOK 2027 — Dorian | Style C

The current main version of NOK 2027, with the three approved Style C Dorian Gray animations: hunting, catching and returning.

## Play on a phone

1. Open the existing GitHub Pages site over HTTPS in Safari (iOS) or Chrome (Android). Select **Spustit kameru** and grant camera access.
2. Open [dorian-targets.html](dorian-targets.html) on another device or print it. Scan the new empty portrait for the intended cover reveal. The original hideout illustration is also supported.
3. Observe the animated Style C 3D figure. Tap **Chytit Doriana**. Dorian turns, tips his hat, waves, runs towards the camera, disappears in golden magic and reveals the exact photographed book cover as the next clue. **Chyceno!** appears at the end of the nominal 5-second sequence.
4. Scan the exact front cover of *Obraz Doriana Graye*, shown in the collection clue and on the target sheet. The automatic nominal 7-second 3D returning sequence lifts the book, opens it, moves Dorian's floating painted portrait inside it, sweeps antique pages and gold magic across the view, closes the book and reveals **Vráceno!**.
5. Refresh: the collection should persist, including the book cover when scanning either hideout again. Reset using **Resetovat**. Existing saved Dorian progress uses the same browser storage key.
6. In **Vyzkoušet bez kamery**, use **Najít Doriana** and **Skenovat knihu** to exercise the same state and animations without live recognition. Demo progress is stored separately so it does not contaminate the camera test.

GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root) → Save.

Desktop: run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. Camera access on a different device requires HTTPS.

## Assets & tracking

- `Dorian_Catch_C.glb`: Style C character and the original looping Idle, plus the 5-second skeletal Catch clip. (No need to download the stand-alone hunt GLB twice: this model includes the hunt clip.)
- `Dorian_Return_C.glb`: textured 3D book, hinge, antique pages and portrait with embedded 7-second Return clip. Uses the exact photographed front cover; interior and back are artistic reconstructions.
- `catch-runtime.js`, `return-runtime.js`: camera-space animations; `capture-effect.js`, `return-effect.js`: gold magic and confirmation timing. Models preload before enabling scanning and catch actions. A busy lock prevents duplicate scans and conflicting mixers.
- Original target indices remain: original hideout (0), existing book cover (1), with new empty portrait (2). The new portrait is a reconstruction of the background in the real printed portrait. After catching Dorian, both the AR overlay and the collection clue use the full original photographed cover (book-target.png), preserving its aspect ratio. The cover clue stays visible until the book is found.
- In the live camera view, the physical book remains behind its virtual animated copy; no camera-feed inpainting is attempted. The no-camera demo uses a reconstructed tabletop for the lift illusion.
- MindAR 1.2.5 and Three.js 0.152.2 are bundled locally with their upstream MIT license notices. No external CDN or server database is required.
- The current game preserves saved Dorian progress. New animation performance and physical target tracking must still be validated on visitor devices.

For target maintenance, serve the repository locally and open `compile-local.html`.
The original two compiled image entries are unchanged; the compiler adds the empty
portrait as the third entry. This helper is for developer maintenance, not gameplay.

## Mobile performance

Live-camera recognition pauses at a finished MindAR processing frame while the catch or return sequence plays. The camera video stays visible. The scanner reacquires targets automatically afterward; the animation uses the last known target pose while tracking is paused, so hold the phone steady for the final reveal.

The 3D geometry, materials and target images are unchanged. Drawing-buffer resolution and decorative gold particle density adapt to measured frame delivery, and the empty WebGL scene is not continuously redrawn. The nominal 5/7-second animation clocks cap their time advance per rendered frame, so slower devices may take longer rather than skip the greeting, run or page sweep. On smooth devices the authored timing and full visual quality remain.

For local diagnostics, add `?debug=perf` to the game URL. In the browser console, `nokDorianDebug()` reports current animation time, tracking status, camera playback, measured FPS, render resolution tier and saved state. No data leaves the device.

Run the dependency-free mobile performance regression checks with `node tests/mobile-performance.mjs` from the repository root.
