# Shot procedure

## Local setup

Use a private working directory per edit. Preserve the master and work from a new path. Keep the shot map, source hashes, clean plates, masks and measured pins together until the edit is accepted. Keep them out of shared examples. Place scratch files under one disposable root and remove them after verification.

The functions use Python, NumPy and OpenCV. The export checker uses PyAV. A tested environment is Python 3.12 with NumPy 2.5.5, opencv-python-headless 5.1.0.95 and av 19.1.0. Use an existing compatible environment or install these packages in a disposable virtual environment. Set `SKILL_DIR` to the absolute installed skill folder. Use FFmpeg and ffprobe for local media operations.

## Inspect and prepare

- Inventory every stream, display rotation, dimensions, pixel aspect, transfer function, presentation times and duration. Decode in presentation order. Index frames from zero. Track repeated animation drawings as holds. Do not derive the timeline by multiplying a rounded frame rate by seconds.
- For each shot record first and last visible frame, reference crop, face, motion, anchor frames, objects in front and lighting changes. Inspect maximum bend, tightest grip, fastest turn and sharpest close-up first.
- Remove camera perspective from a product photo before using it. Crop the print face to the anchor rectangle. Remove background, props, light falloff and baked reflections. Keep exact artwork including registration marks, dosage, units and fine print. Use alpha for ink only when the substrate is restored separately. Do not trace letters from the damaged frames.
- Use a new clean plate per pose. Stabilize the face, mask old ink, raised stickers and their shadows, and recover texture from clean neighbouring regions or aligned frames. For a plain substrate estimate local colour by dividing a blurred image multiplied by a validity mask by the blurred mask, progressively widening the radius where support is sparse. Reject unsupported regions. Retain real seams, wrinkles and tear notches. Restore background separately where a false banner extends past the silhouette.

## Track and project

Use a private shot script. Import the bundled helpers by setting `PYTHONPATH` to `$SKILL_DIR/scripts` for the process. The following function accepts arrays, with no client files or paths built in.

```python
import numpy as np
from surface import composite, track

def patch(frame, face, pins, plate, old_print, foreground, lighting):
    return composite(frame, face, pins, clean=plate, erase=old_print,
                     holdout=foreground, light=lighting, softness=0.65)

def propose(previous, current, pins):
    estimate = track(previous, current, pins)
    rejected = np.argwhere(~np.isfinite(estimate).all(axis=2))
    return estimate, rejected
```

- `frame` and `plate` are equal size uint8 BGR arrays. `face` is uint8 BGR or BGRA with straight alpha, ordered as loaded by OpenCV with unchanged channels. Use one consistent coordinate system. For a crop, subtract its origin from every pin and crop every mask. Keep HDR, high bit depth and colour managed work in a matching precision compositor.
- `pins` is a rectangular array of (x, y) destination coordinates in pixels, ordered left to right and then top to bottom in **artwork space**, even after rotation. Each row and column samples equally spaced locations on the source art. A 2 by 2 grid uses a homography. Example for a flat box: `[[(24,18),(190,24)],[(19,130),(181,138)]]`. Additional rows or columns use a smooth subdivided surface. Add knots along real folds and where the cylindrical face turns away. Pre-filter large artwork to the projected resolution to avoid shimmering thin strokes.
- Set anchors by hand at direction changes and occlusions. `track` uses adjacent frame optical flow and checks the reverse path. Manually replace NaN points. Even an accepted feature may follow a finger. Pin the opening, side seams and stable printed landmarks, compare against independent anchor frames and correct drift in both directions. Avoid interpolation across cuts. Skip invisible frames. Split folded or self-intersecting surfaces. Never mirror the print to fill the back of a pack.
- For complex turns, animate a Blender mesh with the rectified art in UV space. Subdivide the control cage, project its evaluated vertices through the matched camera and render the visible UV pass or sample it back at equally spaced UV knots. Compare the projected seam, zipper and bottom curve with the plate at every turn. Use a separate face and artwork wherever the pack reveals a new panel. Keep the original interior and contents.
- `erase` and `holdout` are full frame float masks in [0, 1]. White erase replaces damaged areas with the clean plate. White holdout restores original foreground over both layers. Omit clean and erase together only if the replacement fully covers old print. Rotoscope the boundary when skin and a badge share a colour. Rebuild the contact shadow as a soft falloff from the finger edge. For steam, estimate opacity and colour separately and composite them last. Restoring the original translucent area wholesale can bring old text back.
- `light` is an optional float multiplier in frame coordinates, single channel or BGR. Derive it from the clean surface relative to its neutral colour. Neutral is 1. Match white ink to local whites. For strong highlights, composite the reflection separately. `softness` is Gaussian sigma in destination pixels. Match lens focus, motion blur and grain to each shot. For a moving blur, integrate the surface over subframe poses before applying foreground masks.

## Encode and verify

The helpers operate on frames. The host must supply the shot edit and encode the result. Feed the source presentation time and time base to the encoder for every frame. Preserve pixels outside the matte before encoding. Copy all original audio streams and their offsets, including the final partial packet. Retain silence when the source is silent. Preserve other requested tracks and metadata. Never overwrite the input or transcode an earlier attempt.

```sh
python "$SKILL_DIR/scripts/verify.py" "$ORIGINAL" "$EXPORT"
```

The checker compares one video stream's dimensions, pixel aspect, rotation, colour tags, frame times and durations, container and video duration, and each audio stream's format, packet bytes and presentation timing. It rejects timing differences even when only the last packet changed. Inspect time bases, edit lists and encoder padding in the muxer if it fails. Re-export from the original timeline. Never patch binary headers to suppress a failure. Check subtitles, HDR side data, stream dispositions and other metadata separately when present.

Decode the saved output. Compare a difference view outside the tracked region for unintended changes, allowing for codec noise. Stabilize the new print against the seams and scrub for jumps. Inspect every occlusion boundary and compare every readable line to the approved face. Watch at normal speed on the target display and slowly through the hardest movement. Small print naturally falls out of focus in wide shots. Artificial sharpness can be as conspicuous as blur.
