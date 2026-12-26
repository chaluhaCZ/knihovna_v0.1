# NOK 2027 — Ztracené příběhy | Style C

Three independent AR quests: Dorian Gray, White Fang (Bílý tesák), and Captain Nemo’s Nautilus. All use the approved 3D models and cinematic animations in the existing browser game. No external CDN or server database is required.

## Play on a phone

1. Open the existing GitHub Pages site over HTTPS in Safari (iOS) or Chrome (Android). Select **Spustit kameru** and grant camera access.
2. Open [dorian-targets.html](dorian-targets.html) on another device or print the targets. Place the empty portrait vertically and the new wolf-track print on the floor. Aim the phone slightly obliquely at the tracks. Place the new nautical-map marker on a wall or table.
3. Dorian: scan the portrait, press **Chytit Doriana**, watch him tip his hat, wave, run toward the camera and disappear in gold magic. His original photographed cover becomes the clue. Scan *Obraz Doriana Graye* to see the seven-second returning animation.
4. White Fang: scan the paw trail and press **Chytit vlka**. He howls, flees diagonally away, gets caught by the rope net, then appears with the red leather collar beside the exact *Bílý tesák* cover (Jack London). Scan the matching edition, and the 3D book opens, the collar lifts off, the wolf jumps into the pages, and the book closes with **Vráceno!**.
5. Nautilus: scan the nautical map and press **Chytit Nautilus**. The periscope turns to the player, bubbles engulf the submarine, and the caught Nautilus appears with the exact *Dvacet tisíc mil pod mořem* cover. Scan that edition to open a watery page portal, see miniature sea animals and watch the submarine sail back into the pages.
6. The quests can be played in any order. The HUD shows all three independently; the correct cover remains a clue until its character is returned. Scanning each caught character's hideout again overlays that specific cover. Scanning a book before catching its own character will not return anything.
7. In **Vyzkoušet bez kamery**, use the find/book buttons to exercise the same game and animations. **Resetovat** resets all three quests in the current mode only. Existing Dorian progress keeps its original localStorage key.

GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root) → Save.
Desktop: run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. Camera access on a different device requires HTTPS.

## Recognition

The combined `assets/targets.mind` has seven targets: original Dorian hideout (0), Dorian book (1), empty Dorian portrait (2), new wolf tracks (3), and exact Bílý tesák cover (4), original nautical-map hideout (5), and exact supplied Dvacet tisíc mil pod mořem cover (6). The first five compiled entries were retained unchanged when the two new entries were appended. `compile-local.html` is a developer helper for recompiling all seven images in order. The floor marker artwork is an original printable trail; it is not a generic paw icon recognition algorithm. Print the supplied target as shown.

## Models and effects

- `assets/dorian/`: original approved Dorian Catch and Return GLBs; original photographed cover; antique page and portrait textures; unchanged animated effects and adaptive playback.
- `assets/wolf/Wolf_Catch_C.glb`: exactly the approved wolf with Hunt_Entrance, Idle and Catch clips, red collar, and articulated howl. The live game hides the collar until the successful catch.
- `assets/wolf/Wolf_Return_C.glb`: approved wolf return skeletal clip; the procedural 3D book opens around the exact supplied photograph. The actual collar is detached during the animation. `book-model.js` and `wolf-return-runtime.js` implement the approved 7-second sequence.
- `assets/wolf/wolf-catch-runtime.js` and `catch-in-game.js`: the approved net, gold magic, diagonal retreat, 45-degree final pose, and audible howl played from the Catch button. Rendering is camera-relative. The real camera video remains underneath the animated copies of the books; it cannot erase the physical book.
- `assets/nautilus/Nautilus_Catch_C.glb`: the approved Style C model with animated propeller and swivelling periscope. One download serves hunt, catch and return; the return hierarchy is cloned while sharing immutable mesh/materials. The bubble overlay and open-book ocean portal with animated fish, jellyfish and octopus are in the Nautilus runtime modules. The new nautical chart marker is original printable artwork.
- MindAR 1.2.5 / Three.js 0.152.2 are bundled locally with their upstream MIT license notices.

## Mobile performance and state

Live-camera recognition pauses at a finished MindAR processing frame during any character's catching/returning animation. The video continues playing. The scanner reacquires automatically afterward. The animation clock caps its advance per rendered frame, so slower devices may take longer rather than skip an important beat. Drawing-buffer resolution and decorative particles adapt to measured frame delivery. Only the active character is animated; empty WebGL scenes are not continuously redrawn.

Progress is local to the browser: `nok-2027-dorian-test-2` `nok-2027-white-fang-v1`, and `nok-2027-nautilus-v1`, with `:demo` appended for the isolated simulation mode. No visitor data is sent anywhere. A single animation lock prevents conflicting captures and automatic returns.

Use `?debug=perf` and `nokGameDebug()` in the browser console to inspect tracking phase, animation time, resolution tier and all three characters' saved progress. The original `nokDorianDebug()` remains an alias. Run the existing dependency-free mobile performance regression with `node tests/mobile-performance.mjs`.
