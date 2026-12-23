DORIAN — return animation | NOK 2027

3.6-second 2.5D character animation for returning Dorian to the portrait on the scanned book cover.

ASSETS
  Dorian_Return_Atlas.png — 32 transparent character frames, 280 × 400 px each,
    arranged in 8 columns and 4 rows (2240 × 1600 px). Created from the original
    Dorian 3D character with a new turning, walking, and reaching motion.
  return-effect.js — draws the sprite, projected approach path, gold portrait-frame
    effect and "Vráceno!" confirmation over a transparent Canvas 2D layer.
  book-reference.webp — the exact supplied photograph of the target book.
  book-target.png — perspective-rectified cover reference, excluding most tabletop.
    Use this image as input when compiling the image-tracking target; the package
    does not include a tracker-specific compiled target.
  preview.html — open this file with the files above in the same folder to play
    the 2.5D animation on the photograph, without the phone camera.

TIMELINE
  0.00–0.42 s: Dorian materializes at the bottom of the book.
  0.42–2.13 s: Dorian turns and walks up toward the framed portrait.
  2.13–2.78 s: he reaches into the painting, shrinks, and blends into it.
  2.83 s: "Vráceno!" appears; onReturned() is called once.
  3.60 s: overlay finishes.

AR INTEGRATION
  Load return-effect.js in the AR game. The existing image tracker must recognize
  the correct book cover and supply its quadrilateral in viewport CSS pixels ordered
  top-left, top-right, bottom-right, bottom-left. Use the book's entire front cover
  as the tracked rectangle, not the inner painted area.

  On successful recognition, verify that Dorian has been caught and not yet returned.
  Then call the following once:

      await DorianReturn.play({
        getQuad: () => currentTrackedBookCorners,
        atlasUrl: 'Dorian_Return_Atlas.png',
        onReturned: () => {
          // Replace with your own game's persistence function.
          markCharacterReturned('dorian');
        }
      });

  The call requires a valid quad at startup. If tracking is briefly lost while the
  sequence is playing, the overlay retains the last known quad. It intentionally
  does not recognize the book, load the camera or store progress independently.
  A drawn confirmation is visual only until your callback successfully saves state.

  For fixed-position/manual compositing, use DorianReturn.draw(ctx, atlas, ms, quad).
  The four target-corner coordinates in the supplied 864×1536 reference photo are:
    TL (119, 276), TR (720, 271), BR (746, 1215), BL (122, 1222).
  This alignment is included in preview.html. In a real AR experience your tracker
  updates the quad on every frame. Test recognition, overlay alignment and collection
  storage on the actual iOS and Android phones before the event.

No new GLB is needed for this 2.5D sequence. Keep the existing Dorian GLB for the
AR hunt and capture animation. The returning sequence is a separate sprite overlay.
