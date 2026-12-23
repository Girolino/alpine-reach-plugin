// Alpine Reach addition, loaded into `hyperframes check` on a Mac. HyperFrames' own detector takes hands
// for faces, so macOS looks at the very same pictures before a text_over_face finding is reported.
// They come from the video before any text is drawn on it, so a face under a title still counts.
// When anything here does not work, HyperFrames' own answer stays.
import "./windows-exe-search.mjs";
import { spawn } from "node:child_process";
import module from "node:module";
import { fileURLToPath } from "node:url";

const HOOK = "alpine-reach.confirm-faces";
// The two lines of HyperFrames this adds to: one keeps the picture of a frame with a face, one asks macOS.
const EDITS = [
  [
    "return { frame: ks[i], t: round(ks[i] / info.fps, 3), boxes };",
    "return { frame: ks[i], t: round(ks[i] / info.fps, 3), boxes, picture: { px, w, h } };",
  ],
  [
    "const found = await faceBoxesAt(info, frames, { signal });",
    `const found = await globalThis[Symbol.for(${JSON.stringify(HOOK)})](await faceBoxesAt(info, frames, { signal }));`,
  ],
];
const HYPERFRAMES_FILE = /\/hyperframes\/dist\/(?:chunk|textOverFace)-[\w-]+\.js$/;
const LOOK_MS = 20_000;
// HyperFrames ends a check that says nothing for 120 s, so the whole second look stays well below that.
const ALL_MS = 40_000;
const GROUP = 16;
const GROUPS_AT_ONCE = 2;

/** Adds the second look to a HyperFrames file, or returns it unchanged when it does not hold these lines. */
export const patched = (source) =>
  EDITS.reduce((text, [line, better]) => (text.split(line).length === 2 ? text.replace(line, () => better) : text), source);

const area = ([, , width, height]) => width * height;
function shared(a, b) {
  const width = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
  const height = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
  return width > 0 && height > 0 ? width * height : 0;
}

/** Keeps the boxes that lie on a face macOS sees. `seen` is null when macOS could not look. */
export function confirmed(boxes, seen) {
  if (!seen) return boxes;
  return boxes.filter((box) => seen.some((face) => shared(box, face) >= 0.3 * Math.min(area(box), area(face))));
}

/** Sends grey pictures of one size to macOS through a pipe, so no frame of the video is written to disk. */
function look(pictures) {
  const { w, h } = pictures[0];
  const script = fileURLToPath(new URL("./mac-faces.js", import.meta.url));
  return new Promise((resolve, reject) => {
    const child = spawn("/usr/bin/osascript", ["-l", "JavaScript", script, String(w), String(h), String(pictures.length)], {
      env: { ...process.env, NODE_OPTIONS: "" },
      stdio: ["pipe", "pipe", "ignore"],
      timeout: LOOK_MS,
    });
    const said = [];
    child.stdout.on("data", (chunk) => said.push(chunk));
    child.on("error", reject);
    child.stdin.on("error", reject);
    child.on("close", () => {
      try {
        resolve(JSON.parse(Buffer.concat(said).toString()));
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.end(Buffer.concat(pictures.map(({ px }) => px)));
  });
}

/** `samples` is HyperFrames' own answer: the boxes of each frame it read, with that frame's picture. */
export async function confirmFaces(samples, lookAt = look, allMs = ALL_MS) {
  const until = Date.now() + allMs;
  const withFace = samples.filter((sample) => sample.boxes.length > 0 && sample.picture);
  const groups = [];
  for (let i = 0; i < withFace.length; i += GROUP) groups.push(withFace.slice(i, i + GROUP));
  const seen = new Map();
  for (let i = 0; i < groups.length && Date.now() < until; i += GROUPS_AT_ONCE) {
    await Promise.all(
      groups.slice(i, i + GROUPS_AT_ONCE).map(async (group) => {
        // One slow group never costs the others.
        const answer = await lookAt(group.map((sample) => sample.picture)).catch(() => []);
        if (answer.length === group.length) group.forEach((sample, k) => seen.set(sample, answer[k]));
      }),
    );
  }
  const missed = withFace.filter((sample) => !seen.get(sample)).length;
  if (missed > 0)
    console.error(`[alpine-reach] check: macOS could not confirm the faces in ${missed} of ${withFace.length} frames, so a hand there can still be reported as a face`);
  return samples.map(({ picture: _picture, ...sample }, i) => ({ ...sample, boxes: confirmed(sample.boxes, seen.get(samples[i])) }));
}

if (process.platform === "darwin" && module.registerHooks) {
  globalThis[Symbol.for(HOOK)] = confirmFaces;
  module.registerHooks({
    load(url, context, next) {
      const loaded = next(url, context);
      if (!HYPERFRAMES_FILE.test(url) || loaded.source == null) return loaded;
      const source = typeof loaded.source === "string" ? loaded.source : new TextDecoder().decode(loaded.source);
      return { ...loaded, source: patched(source) };
    },
  });
}
