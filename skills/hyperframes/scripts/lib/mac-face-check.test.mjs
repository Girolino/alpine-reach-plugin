import assert from "node:assert/strict";
import { test } from "node:test";
import { confirmed, confirmFaces, patched } from "./mac-face-check.mjs";

const face = [0.4, 0.2, 0.2, 0.2];
const hand = [0.1, 0.7, 0.15, 0.15];
const samples = [
  { frame: 3, boxes: [face, hand] },
  { frame: 9, boxes: [hand] },
  { frame: 12, boxes: [] },
];

test("a hand is dropped and a face stays", async () => {
  const asked = [];
  const result = await confirmFaces(samples, "talk.mp4", 30, undefined, async (_file, _fps, frames) => {
    asked.push(frames);
    return [[[0.41, 0.22, 0.17, 0.18]], []];
  });
  assert.deepEqual(asked, [[3, 9]]);
  assert.deepEqual(result.map((sample) => sample.boxes), [[face], [], []]);
});

test("HyperFrames' answer stays when macOS cannot look", async () => {
  const fail = async () => { throw new Error("no ffmpeg"); };
  assert.deepEqual(await confirmFaces(samples, "talk.mp4", 30, undefined, fail), samples);
  assert.deepEqual(confirmed([hand], null), [hand]);
});

test("one group macOS cannot look at does not cost the others", async () => {
  const many = Array.from({ length: 40 }, (_, frame) => ({ frame, boxes: [hand] }));
  const result = await confirmFaces(many, "talk.mp4", 30, undefined, async (_file, _fps, frames) => {
    if (frames.includes(20)) throw new Error("too slow");
    return frames.map(() => []);
  });
  assert.deepEqual(result.filter((sample) => sample.boxes.length > 0).map((sample) => sample.frame), many.slice(16, 32).map((sample) => sample.frame));
});

test("a HyperFrames file with other code is left as it is", () => {
  assert.equal(patched("const other = 1;"), "const other = 1;");
  assert.match(patched("const found = await faceBoxesAt(info, frames, { signal });"), /alpine-reach\.confirm-faces/);
});
