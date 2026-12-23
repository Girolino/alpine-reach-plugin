// Alpine Reach addition, loaded into `hyperframes check` through NODE_OPTIONS. It adds two things to HyperFrames'
// own files as they load: on a Mac, macOS confirms each face (mac-face-check.mjs), and everywhere a note about
// titles that come after their words (late-titles.mjs). A file that does not hold these exact lines is left alone.
import "./windows-exe-search.mjs";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import module from "node:module";
import { join, resolve } from "node:path";
import { lateTitles, wordsVersion } from "./late-titles.mjs";
import { confirmFaces } from "./mac-face-check.mjs";

const FACES = "alpine-reach.confirm-faces";
const TITLES = "alpine-reach.late-titles";
const PROJECT = "alpine-reach.project";
const call = (name) => `globalThis[Symbol.for(${JSON.stringify(name)})]`;

const FACE_EDITS = [
  // Keeps the picture of each frame beside its boxes, then asks macOS about them.
  [
    "return { frame: ks[i], t: round(ks[i] / info.fps, 3), boxes };",
    "return { frame: ks[i], t: round(ks[i] / info.fps, 3), boxes, picture: { px, w, h } };",
  ],
  [
    "const found = await faceBoxesAt(info, frames, { signal });",
    `const found = await ${call(FACES)}(await faceBoxesAt(info, frames, { signal }));`,
  ],
];
const TITLE_EDITS = [
  ["...detectFirstFrameEmpty(frames),", `...detectFirstFrameEmpty(frames),\n    ...await ${call(TITLES)}(frames, probe),`],
  // One hidden HyperFrames process can check several projects, so each check says which one it reads.
  ["beginCheckSnapshots(project.dir);", `beginCheckSnapshots(project.dir);\n  ${call(PROJECT)} = project.dir;`],
];
export const EDITS = [...(process.platform === "darwin" ? FACE_EDITS : []), ...TITLE_EDITS];
const HYPERFRAMES_FILE = /\/hyperframes\/dist\/(?:chunk|textOverFace)-[\w-]+\.js$/;

/** A HyperFrames file with these additions, or unchanged when it does not hold the lines. */
export const patched = (source, edits = EDITS) =>
  edits.reduce((text, [line, better]) => (text.split(line).length === 2 ? text.replace(line, () => better) : text), source);

/** The project this command names: a folder named on the command line, or the folder it was started in. */
function projectFolder() {
  const from = process.env.HYPERFRAMES_PLUGIN_CWD || process.cwd();
  const named = process.argv.slice(2).map((arg) => resolve(from, arg));
  return named.find((path) => existsSync(join(path, "index.html"))) ?? from;
}

/** Changes with these additions and with the words the project remembers. */
function version() {
  try {
    const files = ["check-additions.mjs", "late-titles.mjs", "mac-face-check.mjs", "mac-faces.js"];
    const hash = createHash("sha256").update(wordsVersion(projectFolder()));
    for (const file of files) hash.update(readFileSync(new URL(file, import.meta.url)));
    return hash.digest("hex").slice(0, 16);
  } catch {
    return "unknown";
  }
}

if (module.registerHooks) {
  // HyperFrames shows a passed check again while nothing changed, and lets a hidden process of an earlier check do the
  // next one. Its environment is part of both, so with this neither comes from other additions or older words. That
  // hidden process gets the value from the check that started it and has to keep it.
  process.env.HYPERFRAMES_ALPINE_CHECK ??= version();
  globalThis[Symbol.for(FACES)] = confirmFaces;
  globalThis[Symbol.for(TITLES)] = async (frames, probe) => {
    try {
      return await lateTitles(frames, probe, globalThis[Symbol.for(PROJECT)] ?? projectFolder());
    } catch (error) {
      console.error(`[alpine-reach] check: could not compare the titles with the spoken words: ${error.message}`);
      return [];
    }
  };
  module.registerHooks({
    load(url, context, next) {
      const loaded = next(url, context);
      if (!HYPERFRAMES_FILE.test(url) || loaded.source == null) return loaded;
      const source = typeof loaded.source === "string" ? loaded.source : new TextDecoder().decode(loaded.source);
      return { ...loaded, source: patched(source) };
    },
  });
}
