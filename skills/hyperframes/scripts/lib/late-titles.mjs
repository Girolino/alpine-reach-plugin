// Alpine Reach addition, loaded into `hyperframes check`: a note when a title that repeats spoken words shows up
// more than 0.3 s after they are said. The words come from the transcripts `hyperframes transcribe` made of the
// sound in this film (with the corrected times), or from the captions, whose times are only known per group.
import { closeSync, existsSync, lstatSync, openSync, readdirSync, readFileSync, readSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { extname, join, resolve } from "node:path";
import { ownFolder, replaceFile } from "./link-safe-write.mjs";

const LATE = 0.3;
const CAPTION_LATE = 0.6;
const RECAP = 4; // later than this it is a reminder, not a late title
const RECAP_ONE = 1.5; // the same for a single word, which a speaker also says in passing
const AHEAD = 2; // the same words come again right after it: the title belongs to those
const STORE = [".hyperframes", "alpine-words"];

const bare = (text) => text.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu) ?? [];

const EDGE = 262_144;

/** Names a media file by its size and its first and last bytes, so a moved or copied file is still known. */
function fingerprint(path) {
  const { size } = statSync(path);
  const hash = createHash("sha256").update(String(size));
  const file = openSync(path, "r");
  try {
    for (const from of [0, Math.max(0, size - EDGE)]) {
      const bytes = Buffer.alloc(EDGE);
      hash.update(bytes.subarray(0, readSync(file, bytes, 0, EDGE, from)));
    }
  } finally {
    closeSync(file);
  }
  return hash.digest("hex").slice(0, 24);
}
const storePath = (project, media) => join(project, ...STORE, `${fingerprint(media)}.json`);

/** Remembers the words of a sound file, so that a later check of the same project knows what is said in it. */
export function rememberWords(project, media, words) {
  ownFolder(project, join(...STORE));
  replaceFile(storePath(project, media), JSON.stringify(words));
}

/** Changes whenever the remembered words do. */
export function wordsVersion(project) {
  const folder = join(project, ...STORE);
  if (!existsSync(folder)) return "";
  return readdirSync(folder).sort().map((name) => `${name}@${lstatSync(join(folder, name)).mtimeMs}`).join();
}

/** The words of a sound file: remembered here, or written beside it by media-use's transcribe.mjs. */
function wordsOf(project, media) {
  if (!statSync(media, { throwIfNoEntry: false })?.isFile()) return undefined;
  const remembered = storePath(project, media);
  if (existsSync(remembered)) return JSON.parse(readFileSync(remembered, "utf8"));
  const beside = `${media.slice(0, -extname(media).length)}.transcribe.json`;
  if (!existsSync(beside) || statSync(beside).mtimeMs < statSync(media).mtimeMs) return undefined;
  const transcript = JSON.parse(readFileSync(beside, "utf8"));
  return Array.isArray(transcript) ? transcript : transcript.words;
}

const attribute = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag)?.slice(1).find((value) => value !== undefined);

/** The file a page's `src` names, or undefined for one that is not in this project. */
function localFile(project, source) {
  if (!source || /^(?:[a-z]+:|\/\/)/i.test(source)) return undefined;
  const path = source.replaceAll("&amp;", "&").replace(/[?#].*$/, "");
  try {
    return resolve(project, decodeURIComponent(path));
  } catch {
    return resolve(project, path); // a plain % in the name
  }
}

/** Every word said in the film, in film time, from the transcripts of the files it plays. */
export function transcriptWords(project) {
  const page = readFileSync(join(project, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const said = [];
  for (const { 0: tag, index: from } of page.matchAll(/<(?:audio|video)\b[^>]*>/gi)) {
    // A picture without its sound says nothing: the words are in the <audio> beside it.
    const silent = attribute(tag, "data-has-audio") === "false" || Number(attribute(tag, "data-volume") ?? 1) === 0;
    if (silent || (/\smuted(?=[\s=/>])/i.test(tag.replace(/"[^"]*"|'[^']*'/g, '""')) && attribute(tag, "data-has-audio") !== "true")) continue;
    const file = localFile(project, attribute(tag, "src"));
    const words = file && wordsOf(project, file);
    const start = Number(attribute(tag, "data-start") ?? 0);
    const rate = Number(attribute(tag, "data-playback-rate") ?? 1);
    const offset = Number(attribute(tag, "data-playback-start") ?? attribute(tag, "data-media-start") ?? 0);
    const length = Number(attribute(tag, "data-duration") ?? Infinity);
    if (!words || !Number.isFinite(start) || !(rate > 0) || !Number.isFinite(offset)) continue;
    for (const word of words) {
      const at = start + ((word.voiceStart ?? word.start) - offset) / rate;
      if (at < start - 0.01 || at > start + length) continue;
      for (const text of bare(word.text)) said.push({ text, at, late: LATE, from });
    }
  }
  said.sort((a, b) => a.at - b.at);
  // One recording can play from two tags at once; its words are still said once.
  return said.filter((word, i) => !said.slice(Math.max(0, i - 6), i).some((other) => other.from !== word.from && other.text === word.text && word.at - other.at < 0.05));
}

/** One entry each time a block of text comes on screen: where it is, what it says and between which two samples. */
function appearances(frames, captions) {
  const open = new Map();
  const all = [];
  frames.forEach((frame, index) => {
    const now = new Map();
    for (const part of frame.parts) {
      if (part.captions !== captions || !(part.opacity > 0.05)) continue;
      now.set(part.block, part);
    }
    for (const key of open.keys()) if (!now.has(key)) open.delete(key);
    for (const [key, part] of now) {
      const seen = open.get(key);
      if (seen) seen.until = frame.time;
      else {
        const entry = { block: key, part, text: part.blockText.replace(/\s+/g, " ").trim(), from: frame.time, until: frame.time, before: frames[index - 1]?.time };
        open.set(key, entry);
        all.push(entry);
      }
    }
  });
  return all;
}

/** Every caption word with a time guessed from its place in its group. */
function captionWords(frames) {
  return appearances(frames, true).flatMap(({ text, from, until }) => {
    const words = bare(text);
    const letters = words.reduce((sum, word) => sum + word.length + 1, 0);
    let passed = 0;
    return words.map((word) => {
      const at = from + ((until - from) * passed) / letters;
      passed += word.length + 1;
      return { text: word, at, late: CAPTION_LATE };
    });
  });
}

/** The words a title repeats, as a place in what is said, or undefined. `at` is when the title shows up. */
export function spokenFor(title, at, said) {
  let words = bare(title);
  if (words.length > 2 && /^(?:the|an?)$/.test(words[0])) words = words.slice(1);
  if (words.length === 0 || (words.length === 1 && words[0].length < 5)) return undefined;
  let last;
  for (let i = 0; i + words.length <= said.length; i++) {
    if (!words.every((word, k) => said[i + k].text === word)) continue;
    const { at: spoken, late } = said[i];
    if (spoken >= at - late && spoken <= at + AHEAD) return undefined; // on time, or ahead of its words
    if (spoken < at) last = said[i];
  }
  return last && at - last.at <= (words.length === 1 ? RECAP_ONE : RECAP) ? last : undefined;
}

const round = (value) => Math.round(value * 1000) / 1000;

/** The notes for one film. `frames` are HyperFrames' own samples; `probe` samples one more moment. */
export async function lateTitles(frames, probe, project) {
  const transcript = transcriptWords(project);
  const said = transcript.length > 0 ? transcript : captionWords(frames);
  if (said.length === 0) return [];
  const notes = [];
  for (const title of appearances(frames, false)) {
    if (title.before === undefined || ![title.before, title.from].some((at) => spokenFor(title.text, at, said))) continue;
    // It shows up between these two. The note counts from the first of them, so a doubt is never a late title.
    let [out, shown] = [title.before, title.from];
    for (let k = 0; k < 8 && shown - out > 0.02; k++) {
      const middle = (out + shown) / 2;
      const frame = await probe(middle).catch(() => undefined);
      if (!frame) break;
      const there = frame.parts.some((part) => part.block === title.block && part.opacity > 0.05);
      if (there) shown = middle;
      else out = middle;
    }
    const spoken = spokenFor(title.text, out, said);
    if (!spoken) continue;
    const { part } = title;
    const about = spoken.late === LATE ? "" : "about ";
    notes.push({
      code: "title_late",
      severity: "info",
      message: `"${title.text.slice(0, 60)}" shows up at ${shown.toFixed(2)} s, ${about}${(shown - spoken.at).toFixed(1)} s after it is said (${about}${spoken.at.toFixed(2)} s). Start it with the words.`,
      text: title.text,
      selector: part.blockSelector || part.selector,
      dataAttributes: {},
      sourceFile: part.sourceFile,
      bbox: { x: part.rect.left, y: part.rect.top, width: part.rect.width, height: part.rect.height },
      time: round(shown),
      spokenAt: round(spoken.at),
      wordTimes: spoken.late === LATE ? "transcript" : "captions",
    });
  }
  return notes;
}
