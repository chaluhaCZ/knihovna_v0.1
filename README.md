# NOK 2027 — Test 2: Dorian

This separate branch tests the December 23 image-tracking design. The original November fox/octopus hunt remains at [legacy.html](legacy.html) and its marker sheet at [markers.html](markers.html); main is unchanged.

## Phone test

1. Open the GitHub Pages site over HTTPS in Safari (iOS) or Chrome (Android). Select **Spustit kameru** and grant camera access.
2. Open [dorian-targets.html](dorian-targets.html) on another device or print it. Scan the Dorian illustration. A real animated 3D GLB should appear approximately larger than the target.
3. Tap **Chytit Doriana**. The Catch animation and suction overlay play for 2.8 seconds and the character is saved as caught.
4. Scan the exact front cover of *Obraz Doriana Graye* shown on the target sheet. The automatic 3.6-second 2.5D return animation approaches the portrait, enters it and marks Dorian returned. Hold the book steady.
5. Refresh: the collection should persist. Reset the phone's Test 2 collection using **Resetovat**.
6. In **Vyzkoušet bez kamery**, use **Najít Doriana** and **Skenovat knihu** to exercise the same state and animations without live recognition. Demo progress is stored separately so it does not contaminate the camera test.

GitHub Pages: Settings → Pages → Deploy from a branch → test-2 → / (root) → Save. To restore the original published version select main again. Do not merge this experimental branch until it has been tested on actual iOS and Android devices.

Desktop: run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. Camera access on a different device requires HTTPS.

## Assets & tracking

- The combined animated `Dorian_Storybook_Catch.glb` contains today's Idle and Catch clips; the catch overlay and return sprite atlas use today's reusable effect scripts.
- The return target is the perspective-rectified photograph of the supplied cover. The hideout target is the existing Dorian model preview, selected provisionally for testing. The compiled MindAR file contains these in order: hideout (0), book (1).
- MindAR 1.2.5 and Three.js 0.152.2 are bundled locally with their upstream MIT license notices. No external CDN or server database is required.
- The test-only storage keys are distinct from the original game. A production rollout still needs validation of real-book target recognition, camera permissions, visual tracking/scale, and performance on visitor devices.
