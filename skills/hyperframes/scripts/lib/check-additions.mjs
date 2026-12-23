// Alpine Reach addition, loaded into `hyperframes check` through NODE_OPTIONS. It adds two things to HyperFrames'
// own files as they load: on a Mac, macOS confirms each face (mac-face-check.mjs), and everywhere a note about
// titles that come after their words (late-titles.mjs). A file that does not hold these exact lines is left alone.
import "./windows-exe-search.mjs";
import { existsSync } from "node:fs";
import module from "node:module";
import { join, resolve } from "node:path";
import { lateTitles, wordsVersion } from "./late-titles.mjs";
import { confirmFaces } from "./mac-face-check.mjs";

const FACES = "alpine-reach.confirm-faces";
const TITLES = "alpine-reach.late-titles";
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
];
export const EDITS = [...(process.platform === "darwin" ? FACE_EDITS : []), ...TITLE_EDITS];
const HYPERFRAMES_FILE = /\/hyperframes\/dist\/(?:chunk|textOverFace)-[\w-]+\.js$/;

/** A HyperFrames file with these additions, or unchanged when it does not hold the lines. */
export const patched = (source, edits = EDITS) =>
  edits.reduce((text, [line, better]) => (text.split(line).length === 2 ? text.replace(line, () => better) : text), source);

/** The project this check reads: a folder named on the command line, or the folder it was started in. */
function projectFolder() {
  const from = process.env.HYPERFRAMES_PLUGIN_CWD || process.cwd();
  const named = process.argv.slice(2).map((arg) => resolve(from, arg));
  return named.find((path) => existsSync(join(path, "index.html"))) ?? from;
}

if (module.registerHooks) {
  // HyperFrames shows a passed check again while nothing changed, and its HYPERFRAMES_ settings are part of that.
  // With this one, an answer from other additions or from before a transcript is not reused.
  process.env.HYPERFRAMES_ALPINE_CHECK = `2 ${wordsVersion(projectFolder())}`;
  globalThis[Symbol.for(FACES)] = confirmFaces;
  globalThis[Symbol.for(TITLES)] = async (frames, probe) => {
    try {
      return await lateTitles(frames, probe, projectFolder());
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
