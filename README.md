# NOK 2027 — Ztracené příběhy | Style C

Two independent AR quests: Dorian Gray and White Fang (Bílý tesák). Both use the approved 3D models and cinematic animations in the existing browser game. No external CDN or server database is required.

## Play on a phone

1. Open the existing GitHub Pages site over HTTPS in Safari (iOS) or Chrome (Android). Select **Spustit kameru** and grant camera access.
2. Open [dorian-targets.html](dorian-targets.html) on another device or print the targets. Place the empty portrait vertically and the new wolf-track print on the floor. Aim the phone slightly obliquely at the tracks.
3. Dorian: scan the portrait, press **Chytit Doriana**, watch him tip his hat, wave, run toward the camera and disappear in gold magic. His original photographed cover becomes the clue. Scan *Obraz Doriana Graye* to see the seven-second returning animation.
4. White Fang: scan the paw trail and press **Chytit vlka**. He howls, flees diagonally away, gets caught by the rope net, then appears with the red leather collar beside the exact *Bílý tesák* cover (Jack London). Scan the matching edition, and the 3D book opens, the collar lifts off, the wolf jumps into the pages, and the book closes with **Vráceno!**.
5. The quests can be played in either order. The HUD shows both independently; the correct cover remains a clue until its character is returned. Scanning each caught character's hideout again overlays that specific cover. Scanning a book before catching its own character will not return anything.
6. In **Vyzkoušet bez kamery**, use the find/book buttons to exercise the same game and animations. **Resetovat** resets both quests in the current mode only. Existing Dorian progress keeps its original localStorage key.

GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root) → Save.
Desktop: run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. Camera access on a different device requires HTTPS.

## Recognition

The combined `assets/targets.mind` has five targets: original Dorian hideout (0), Dorian book (1), empty Dorian portrait (2), new wolf tracks (3), and exact Bílý tesák cover (4). The first three compiled entries were retained unchanged when the two new entries were appended. `compile-local.html` is a developer helper for recompiling all five images in order. The floor marker artwork is an original printable trail; it is not a generic paw icon recognition algorithm. Print the supplied target as shown.

## Models and effects

- `assets/dorian/`: original approved Dorian Catch and Return GLBs; original photographed cover; antique page and portrait textures; unchanged animated effects and adaptive playback.
- `assets/wolf/Wolf_Catch_C.glb`: exactly the approved wolf with Hunt_Entrance, Idle and Catch clips, red collar, and articulated howl. The live game hides the collar until the successful catch.
- `assets/wolf/Wolf_Return_C.glb`: approved wolf return skeletal clip; the procedural 3D book opens around the exact supplied photograph. The actual collar is detached during the animation. `book-model.js` and `wolf-return-runtime.js` implement the approved 7-second sequence.
- `assets/wolf/wolf-catch-runtime.js` and `catch-in-game.js`: the approved net, gold magic, diagonal retreat, 45-degree final pose, and audible howl played from the Catch button. Rendering is camera-relative. The real camera video remains underneath the animated copies of the books; it cannot erase the physical book.
- MindAR 1.2.5 / Three.js 0.152.2 are bundled locally with their upstream MIT license notices.

## Mobile performance and state

Live-camera recognition pauses at a finished MindAR processing frame during either character's catching/returning animation. The video continues playing. The scanner reacquires automatically afterward. The animation clock caps its advance per rendered frame, so slower devices may take longer rather than skip an important beat. Drawing-buffer resolution and decorative particles adapt to measured frame delivery. Only the active character is animated; empty WebGL scenes are not continuously redrawn.

Progress is local to the browser: `nok-2027-dorian-test-2` and `nok-2027-white-fang-v1`, with `:demo` appended for the isolated simulation mode. No visitor data is sent anywhere. A single animation lock prevents conflicting captures and automatic returns.

Use `?debug=perf` and `nokGameDebug()` in the browser console to inspect tracking phase, animation time, resolution tier and both characters' saved progress. The original `nokDorianDebug()` remains an alias. Run the existing dependency-free mobile performance regression with `node tests/mobile-performance.mjs`.
