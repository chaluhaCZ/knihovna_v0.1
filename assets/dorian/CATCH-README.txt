DORIAN — catching animation | NOK 2027

Files
  Dorian_Storybook_Catch.glb — original mobile-friendly Dorian model with two clips: Idle and Catch.
  capture-effect.js — reusable, dependency-free screen-space suction effect and Czech confirmation.

Sequence (2.8 seconds)
  0.00–0.35   Dorian reacts to the pull.
  0.35–1.65   Dorian is drawn toward the camera, with spinning and flailing arms.
  1.65–2.00   The model rapidly contracts into the centre of the suction effect; final flash.
  2.02        The Chyceno! confirmation appears and the onCollected callback runs.
  2.80        The overlay removes itself.

Integration
  1. Load Dorian_Storybook_Catch.glb and capture-effect.js in your AR page.
  2. Continue playing the existing Idle clip until the capture button is pressed.
  3. Stop Idle and start Catch once (not looping), from its first frame.
     The Catch clip moves in the model's LOCAL +Z direction (its front). Orient Dorian
     toward the phone camera before capture; keep the AR marker/root visible during the animation.
     The animation itself scales its model to nearly zero and holds that final pose.
  4. Use this example with your own animation controller and collection storage:

      await DorianCapture.play({
        center: { x: 0.5, y: 0.47 }, // normalized screen coordinates of suction focus
        playClip: (name) => {
          // Start animation named "Catch" once, with clamp/hold on finish.
          playModelAnimationOnce(name);
        },
        onCollected: () => {
          // Use your game's saved-collection function and hide the captured model.
          addCharacterToCollection('dorian');
          hideDorian();
        }
      });

  Replace playModelAnimationOnce, addCharacterToCollection, and hideDorian with your
  own app functions. Guard against duplicate captures in your button handler. The UI
  script does not implement tracking, asset loading, or persistent collection storage;
  it calls your existing game at the specified time. It does render the actual Chyceno!
  screen confirmation, even when your model is rendered in a separate canvas.

  For Blender editing, import the GLB and select the imported Catch animation.
  The glTF model geometry/materials and its existing Idle clip are unchanged.

The preview video uses the actual same model pose timeline and screen-effect script,
with an illustrative collection counter. The capture has not yet been connected to
or tested with a live phone camera/marker.
