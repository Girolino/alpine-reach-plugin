import assert from "node:assert/strict";
import { test } from "node:test";
import { confirmed, confirmFaces, patched } from "./mac-face-check.mjs";

const face = [0.4, 0.2, 0.2, 0.2];
const hand = [0.1, 0.7, 0.15, 0.15];
const picture = { px: Buffer.alloc(4), w: 2, h: 2 };
const samples = [
  { frame: 3, boxes: [face, hand], picture },
  { frame: 9, boxes: [hand], picture },
  { frame: 12, boxes: [], picture },
];

test("a hand is dropped and a face stays", async () => {
  const asked = [];
  const result = await confirmFaces(samples, async (pictures) => {
    asked.push(pictures.length);
    return [[[0.41, 0.22, 0.17, 0.18]], []];
  });
  assert.deepEqual(asked, [2]);
  assert.deepEqual(result, [{ frame: 3, boxes: [face] }, { frame: 9, boxes: [] }, { frame: 12, boxes: [] }]);
});

test("HyperFrames' answer stays when macOS cannot look", async () => {
  const fail = async () => { throw new Error("too slow"); };
  assert.deepEqual((await confirmFaces(samples, fail)).map((sample) => sample.boxes), samples.map((sample) => sample.boxes));
  assert.deepEqual(confirmed([hand], null), [hand]);
});

test("one group macOS cannot look at does not cost the others", async () => {
  const many = Array.from({ length: 40 }, (_, frame) => ({ frame, boxes: [hand], picture: { ...picture, frame } }));
  const result = await confirmFaces(many, async (pictures) => {
    if (pictures.some(({ frame }) => frame === 20)) throw new Error("too slow");
    return pictures.map(() => []);
  });
  assert.deepEqual(result.filter((sample) => sample.boxes.length > 0).map((sample) => sample.frame), many.slice(16, 32).map((sample) => sample.frame));
});

test("a slow Mac stops looking before HyperFrames gives up on the check", async () => {
  const many = Array.from({ length: 300 }, (_, frame) => ({ frame, boxes: [hand], picture }));
  let looks = 0;
  const result = await confirmFaces(many, async () => {
    looks++;
    await new Promise((resolve) => setTimeout(resolve, 60));
    throw new Error("too slow");
  }, 50);
  assert.equal(looks, 2);
  assert.equal(result.filter((sample) => sample.boxes.length > 0).length, 300);
});

test("macOS answers for grey pictures sent through the pipe", { skip: process.platform !== "darwin" }, async () => {
  const blank = { px: Buffer.alloc(320 * 240, 128), w: 320, h: 240 };
  const result = await confirmFaces([{ frame: 0, boxes: [hand], picture: blank }, { frame: 1, boxes: [face], picture: blank }]);
  assert.deepEqual(result.map((sample) => sample.boxes), [[], []]);
});

test("a HyperFrames file with other code is left as it is", () => {
  assert.equal(patched("const other = 1;"), "const other = 1;");
  assert.match(patched("const found = await faceBoxesAt(info, frames, { signal });"), /alpine-reach\.confirm-faces/);
});
