// Alpine Reach addition, loaded into `hyperframes check` on a Mac. HyperFrames' own detector takes hands
// for faces, so macOS looks at the same source frames before a text_over_face finding is reported.
// The frame comes from the video before any text is drawn on it, so a face under a title still counts.
// When anything here does not work, HyperFrames' own answer stays.
import "./windows-exe-search.mjs";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import module from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const HOOK = "alpine-reach.confirm-faces";
const CALL = "const found = await faceBoxesAt(info, frames, { signal });";
const DETECTOR = /\/hyperframes\/dist\/textOverFace-[\w-]+\.js$/;
const LOOK_MS = 20_000;
const GROUP = 16;
const GROUPS_AT_ONCE = 2;
const AT_ONCE = 4;
const exec = promisify(execFile);

/** Adds the second look to HyperFrames' face file, or returns it unchanged when that file is different. */
export function patched(source) {
  if (source.split(CALL).length !== 2) return source;
  return source.replace(
    CALL,
    `const found = await globalThis[Symbol.for(${JSON.stringify(HOOK)})](await faceBoxesAt(info, frames, { signal }), file, info.fps, signal);`,
  );
}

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

async function look(file, fps, frames, signal) {
  const folder = mkdtempSync("/private/tmp/alpine-faces-");
  const options = { signal, timeout: LOOK_MS, env: { ...process.env, NODE_OPTIONS: "" } };
  try {
    const pictures = frames.map((frame) => join(folder, `${frame}.png`));
    for (let i = 0; i < frames.length; i += AT_ONCE) {
      await Promise.all(
        frames.slice(i, i + AT_ONCE).map((frame, k) =>
          exec(
            process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg",
            // prettier-ignore
            ["-v", "error", "-nostdin", "-ss", String(Math.max(0, (frame - 0.25) / fps)), "-i", file, "-frames:v", "1", "-vf", "scale='min(1280,iw)':-2", pictures[i + k]],
            options,
          ),
        ),
      );
    }
    const script = fileURLToPath(new URL("./mac-faces.js", import.meta.url));
    const { stdout } = await exec("/usr/bin/osascript", ["-l", "JavaScript", script, ...pictures], options);
    return JSON.parse(stdout);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** What macOS sees in each frame, or null for a frame it could not look at. One slow group never costs the others. */
async function lookInGroups(file, fps, frames, signal, lookAt) {
  const groups = [];
  for (let i = 0; i < frames.length; i += GROUP) groups.push(frames.slice(i, i + GROUP));
  const seen = [];
  for (let i = 0; i < groups.length; i += GROUPS_AT_ONCE) {
    const answers = await Promise.all(
      groups.slice(i, i + GROUPS_AT_ONCE).map(async (group) => {
        const answer = await lookAt(file, fps, group, signal).catch(() => []);
        return answer.length === group.length ? answer : group.map(() => null);
      }),
    );
    seen.push(...answers.flat());
  }
  return new Map(frames.map((frame, i) => [frame, seen[i]]));
}

/** `samples` is HyperFrames' own answer: `{ frame, boxes }` for each source frame it read. */
export async function confirmFaces(samples, file, fps, signal, lookAt = look) {
  const frames = samples.filter((sample) => sample.boxes.length > 0).map((sample) => sample.frame);
  const seen = await lookInGroups(file, fps, frames, signal, lookAt);
  return samples.map((sample) => ({ ...sample, boxes: confirmed(sample.boxes, seen.get(sample.frame)) }));
}

if (process.platform === "darwin" && module.registerHooks) {
  globalThis[Symbol.for(HOOK)] = confirmFaces;
  module.registerHooks({
    load(url, context, next) {
      const loaded = next(url, context);
      if (!DETECTOR.test(url) || loaded.source == null) return loaded;
      const source = typeof loaded.source === "string" ? loaded.source : new TextDecoder().decode(loaded.source);
      return { ...loaded, source: patched(source) };
    },
  });
}
