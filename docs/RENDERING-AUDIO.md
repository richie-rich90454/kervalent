# Rendering and sound

## Land, motion and water

The WebGL 2 renderer uses Three.js. An island is a local triangle batch assembled from irregular radial rings, folded mountains, field rows, a water ribbon, roads, pier steps, dwellings and region-dependent production buildings. Roofs have explicit gables. Region and seeded variation affect shore shape, elevation, growth, canopy and architecture. Each island shares one flat-shaded vertex-color material. New building groups are generated when a project threshold or ward count changes. Mills have their own rotor. Scene teardown releases obsolete batch geometry. Ship and cart transforms are sent to two instanced meshes. Dashed routes are batched by color. Beyond 16 islands a 256-square single-channel distance texture replaces the per-pixel scan of every shore. Only cells within two radii are updated in the rasterization pass.

An orthographic camera rotates about its target and zooms with a short interpolant. Both tap selection and drag reconstruction use a viewing ray. A moving island previews the same mass-weighted constraints used after release. Angular and positional interpolation are visual only. Reduced motion removes easing, rain, rotor motion and moving ocean noise. Dynamic sun and sky strength follow a 26-week stylized light cycle. A separate 52-week tint represents the seasons.

The sea shader combines anisotropic noise, distance to simulated shores, pale water near land and broken foam. It does not solve the weather stencil. The Weather layer uploads the 14 by 14 field as a linear-filtered single-channel texture. Labels show the island risk that includes risk factors beyond weather. Rain particles have a global budget of 1,200 and a per-island budget of 75. Boats refer to a real manifest in transit. In a wide view the first 96 active inter-island records are visualized. The trade table contains all of them. Trips between wards on one island have no separate watercraft.

The renderer starts at device ratio capped at one for Auto and two for High. Auto reduces resolution and turns off shadow mapping after a sustained high frame interval. Low uses 0.78 pixel ratio. The large-world panoramic model reduces ring, tree and building detail. The renderer relies on geometry batching and Three.js frustum culling. It has no measured hardware-GPU frame budget on the reference host. WebGL context loss pauses play. Restoration reconstructs island batches. A missing WebGL 2 context displays a compatibility message.

## Signal path

A pointer or keyboard gesture starts the browser audio context. Music, sea and effects each have an independent gain feeding master, a dynamics compressor, an analyzer and the device. The same post-compressor signal is available to the recording tool. Controls slew gain changes over 40 ms. A global ceiling of 28 scheduled transient voices and a 90 ms repeat guard protect the mix. Each voice disconnects after its envelope ends.

The sea is a generated four-second noise buffer with moving low-pass cutoff and a weather-dependent gain. Ship horns require an active shipment. Harbor sounds accompany arrivals, settlement textures follow the first investments, and high exposure adds low filtered noise. Rotating a fragment uses a short rising sequence. Anchoring combines a downward noise sweep and two knocks. Binding uses three timber-like attacks. Cutting releases a descending fracture sound. Selection, drag, invalid moves, shortages, recovery, branches and victory have distinct cues.

An independent pseudo-random stream selects tones and rests from two original interval sets. The score tracks smoothed exposure and supply deficits. It changes timing, chord color and register with multi-second note tails. The scheduler uses the audio clock so speeding up the economy does not transpose the mix. A seeded score is independent of the game generator. Capture used MediaRecorder on the actual Web Audio output, with fades and gain adjustment in FFmpeg.

## Recreate media

Run the build and install Playwright Chromium. Run the art, record and record-weather tools from the project root using Node. The two record scripts add a visible pointer for screen capture and route the existing mix to a recorder. The art script also captures a close camera view with the controls hidden. The cut script uses timings from the included demonstration. Inspect the generated marker files and adjust the trim points for a new machine, then update the captions and metadata to match the edited length. No playback claim substitutes an analyzer reading for a human listening test.
