# NOK 2027 — Ztracené příběhy | Style C

Four independent AR quests: Dorian Gray, White Fang (Bílý tesák), Captain Nemo’s Nautilus, and the Little Prince (Malý princ). All use the approved 3D models and cinematic animations in the existing browser game. No external CDN or server database is required.

## UI redesign branch

This development branch starts from the complete working main release. The approved onboarding uses #097FA6 and has four screens: permission, live camera story, four actual hunting-target images, then the short fictional **Dračí les** catching/returning tutorial. Press **Povolit kameru zde** to grant camera access, **Které postavy hledáme dnes?** for the guide, **Jak postavy chytit?** for the tutorial and **Začít hledat** to enter the existing game. One camera stream is retained throughout; recognition and model loading begin only when the final button is pressed. The lightweight tutorial loop stops when the player starts the game. The fictional art is not part of the target database. The default opening has no demo button; use `?demo=1` or `?debug=perf` for the isolated demo.

## Play on a phone

1. Open the existing GitHub Pages site over HTTPS in Safari (iOS) or Chrome (Android). Select **Povolit kameru zde**, grant camera access and wait for the real camera preview. Read the story overlay, then select **Které postavy hledáme dnes?**. View the actual hunting images and select **Jak postavy chytit?**. Select **Začít hledat** to enter the game.
2. Open [dorian-targets.html](dorian-targets.html) on another device or print the targets. Place the empty portrait vertically and the new wolf-track print on the floor. Aim the phone slightly obliquely at the tracks. Place the nautical-map marker and the fox image on a wall or table.
3. Dorian: scan the portrait, press **Chytit Doriana**, watch him tip his hat, wave, run toward the camera and disappear in gold magic. His original photographed cover becomes the clue. Scan *Obraz Doriana Graye*, press **Vrátit**, and see the seven-second returning animation.
4. White Fang: scan the paw trail and press **Chytit vlka**. He howls, flees diagonally away, gets caught by the rope net, then appears with the red leather collar beside the exact *Bílý tesák* cover (Jack London). Scan the matching edition and press **Vrátit**; the 3D book opens, the collar lifts off, the wolf jumps into the pages, and the book closes with **Vráceno!**.
5. Nautilus: scan the nautical map and press **Chytit Nautilus**. The periscope turns to the player, bubbles engulf the submarine, and the caught Nautilus appears with the exact *Dvacet tisíc mil pod mořem* cover. Scan that edition and press **Vrátit** to open a watery page portal, see miniature sea animals and watch the submarine sail back into the pages.
6. Little Prince: scan the fox image and press **Chytit Malého prince**. The fox dissolves into golden sparks; a red rose grows, the prince smells it, and he lies down on his left shoulder with his head toward the rose. Scan the supplied *Malý princ* Albatros cover and press **Vrátit**: the book shakes among stars, the sleeping prince floats toward it, wakes, stands on the asteroid precisely at the illustrated position, and merges into the original cover with **Vráceno!**.
7. The quests can be played in any order. The compact **Postavy** panel shows all four independently without a top toolbar or routine status area. Tap any tile for a full-screen, uncropped scan image (**Kde postavu hledat?**), the matching book cover after catching (**Kterou knihu hledat?**), or the restored book cover after returning. **Zpět** closes the clue without restarting the camera. The red **Resetovat** button retains its confirmation. Scanning each caught character's hideout again overlays that specific cover. A **Vrátit** button is shown only when the corresponding captured character's book is recognized, and hides if the target is lost. No return animation begins without that button. Scanning a book before catching its own character will not return anything.
8. Open the game with `?demo=1` and select **Vyzkoušet bez kamery**; use the find/book buttons to exercise the same game and animations. **Resetovat** resets all four quests in the current mode only. Existing Dorian progress keeps its original localStorage key.

GitHub Pages production remains on `main`. Do not change the production Pages source for this development branch. To test it separately, serve this branch on localhost or deploy a separate HTTPS preview.
Desktop: run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. Camera access on a different device requires HTTPS.

## Recognition

The combined assets/targets.mind has eight targets: empty Dorian portrait (0), Dorian book (1), wolf tracks (2), Bílý tesák cover (3), nautical-map hideout (4), Dvacet tisíc mil pod mořem cover (5), the fox image (6), and exact supplied Malý princ cover (7). The legacy Dorian scanning image has been removed; only the approved empty portrait is an active Dorian hunting target. All eight retained compiled entries are unchanged apart from their order. compile-local.html recompiles exactly these eight images in order. The markers are specific printable images, not generic character or icon recognition. Print the supplied targets as shown and scan the matching book editions. All character progress keys remain unchanged.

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

Use `?debug=perf` and `nokGameDebug()` in the browser console to inspect tracking phase, animation time, resolution tier and all four characters' saved progress. The original `nokDorianDebug()` remains an alias. Run the existing dependency-free mobile performance regression with `node tests/mobile-performance.mjs`.


## Little Prince final assets
- assets/prince/Little_Prince_Catch_C.glb — the approved articulated prince, fox and rose, including the final seven-second Catch clip with golden fox dissolve and side-sleep. Hunt uses Hunt_Entrance followed by Idle; the return stage clones the hierarchy while sharing immutable geometry and samples the actual sleeping/standing poses.
- assets/prince/Little_Prince_book_cover.webp — exact supplied Albatros book cover, both recognition target and post-catch clue. The localized blank texture is only used for the returning animation, and the unaltered cover is restored on completion.
- assets/prince/prince-catch-runtime.js, catch-in-game.js and prince-return-runtime.js — gold sparks, rose reveal, sleeping pose, stars, shaking 3D book, precise placement, original artwork restore. Adaptive frame clock and tracking gate preserve cinematic beats on weaker phones. The existing three localStorage keys remain unchanged; the prince uses nok-2027-little-prince-v1. No physical phone's saved progress is reset by deployment.
