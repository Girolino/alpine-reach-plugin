// Alpine Reach addition. A transcript often starts a word before the voice does and lets the last word of a
// sentence run on into the silence. The sound decides: each word gets `voiceStart` and `voiceEnd` beside its
// own `start` and `end`, which stay as they were.
import "./windows-exe-search.mjs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { assertLiteralMediaPath, selfContainedInput } from "./literal-media-input.mjs";

const RATE = 16_000;
const STEP = RATE / 100; // one level every 10 ms
const RISE = 8; // the voice is this many dB above the quiet around it...
const HOLD = 4; // ...for 40 ms
const PAUSE = 35; // a word is over once 350 ms of quiet follow it
const GAP = 6; // two sentences have at least 60 ms between them
const AROUND = 60;
const VOICE_OVER_QUIET = 14; // less than this between voice and quiet: there is no real quiet to measure against

const percentile = (values, share) => Float32Array.from(values).sort()[Math.floor((values.length - 1) * share)];
const at = (seconds) => Math.round(seconds * 100);
const seconds = (step) => Math.round(step) / 100;

/** The loudness of every 10 ms of a file, in dB. */
export function readLevels(file) {
  assertLiteralMediaPath(file);
  return new Promise((resolve, reject) => {
    // prettier-ignore
    const child = spawn(process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg", ["-v", "error", "-nostdin", ...selfContainedInput(file), "-i", file, "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], { stdio: ["ignore", "pipe", "pipe"] });
    const levels = [];
    let rest = Buffer.alloc(0);
    let said = "";
    child.stderr.on("data", (chunk) => (said = (said + chunk).slice(-2000)));
    child.stdout.on("data", (chunk) => {
      const pcm = rest.length ? Buffer.concat([rest, chunk]) : chunk;
      let from = 0;
      for (; from + STEP * 2 <= pcm.length; from += STEP * 2) {
        let sum = 0;
        for (let i = 0; i < STEP; i++) sum += pcm.readInt16LE(from + i * 2) ** 2;
        levels.push(10 * Math.log10(sum / STEP + 1));
      }
      rest = pcm.subarray(from);
    });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 && levels.length > 0 ? resolve(levels) : reject(new Error(said.trim() || "no sound in this file"))));
  });
}

/** Gives every word of a list its `voiceStart` and `voiceEnd`. The words themselves are not changed. */
export function voiceTimes(words, levels) {
  if (levels.length === 0) return words;
  const speech = percentile(levels, 0.92);
  // How loud a sound near this step has to be to count as voice, or undefined when nothing near it is quiet.
  const bar = (step) => {
    const near = levels.slice(Math.max(0, step - AROUND), step + AROUND);
    const quiet = near.length ? percentile(near, 0.1) : speech;
    return speech - quiet >= VOICE_OVER_QUIET ? quiet + RISE : undefined;
  };
  const held = (step, loud) => {
    for (let k = step; k < step + HOLD; k++) if (!(levels[k] > loud)) return false;
    return true;
  };

  // A burst of 10 ms, as the end of "it", has to be clearly louder than the bar; a tick in the quiet is not.
  const sounds = (step, loud) =>
    levels[step] > loud + 6 || (levels[step] > loud && (levels[step - 1] > loud || levels[step + 1] > loud));

  const timed = [];
  for (const [i, word] of words.entries()) {
    const before = timed.at(-1);
    const after = words[i + 1];
    const start = at(word.start);
    const end = Math.max(start + 1, at(word.end));
    const floor = before ? at(before.voiceEnd) : 0;
    let from = Math.max(start, floor);
    let to = Math.max(end, from + 1);

    // The start: forward to the voice, or back to it when the transcript is late. The whole word can lie before it.
    const paused = !before || word.start - before.voiceEnd >= 0.2 || /[.?!…]["'”’)]*$/.test(before.text);
    const startBar = paused ? bar(from) : undefined;
    if (startBar !== undefined) {
      const roof = Math.max(end, Math.min(end + 70, after ? at(after.end) : end + 70));
      let k = from;
      if (held(k, startBar)) {
        while (k > Math.max(floor, from - 30) && levels[k - 1] > startBar) k--;
      } else {
        while (k < roof - HOLD && !held(k, startBar)) k++;
      }
      if (held(k, startBar)) from = k;
      if (from > end - HOLD) to = from + Math.max(HOLD, Math.min(end - start, after ? Math.floor((at(after.end) - from) / 2) : end - start));
    }

    // The end: the last sound before a real pause.
    const closes = !after || after.start - word.end >= 0.2 || /[.?!…]["'”’)]*$/.test(word.text);
    const roof = Math.min(levels.length, after ? Math.max(to, Math.min(at(after.start), to + 30)) : to + 30);
    let last = -1;
    let quiet = 0;
    for (let k = from; k < roof && quiet < PAUSE; k++) {
      const loud = bar(k);
      // Without quiet around it, as over music, the sound cannot move the end past the transcript's.
      if (loud === undefined && k >= end) break;
      if (loud === undefined || sounds(k, loud)) (last = k), (quiet = 0);
      else quiet++;
    }
    if (last >= from && (closes || quiet >= PAUSE)) to = last + 1;
    else if (last < 0 && quiet >= PAUSE && before) {
      // All of the word lies in the quiet: it was said just before, inside the time given to the word before it.
      let k = from;
      while (k > from - 30 && k > at(before.voiceStart) + 2 * HOLD && !sounds(k - 1, bar(k) ?? -1)) k--;
      if (sounds(k - 1, bar(k) ?? -1)) {
        to = k;
        from = to - Math.min(12, Math.floor((to - at(before.voiceStart)) / 2));
        before.voiceEnd = Math.min(before.voiceEnd, seconds(from));
      }
    }
    // The next sentence can begin inside the time given to this word: then this one ends at the gap between them.
    if (closes && after && to >= at(after.start) - 2) {
      let next = to;
      while (next > to - 30 && next > from && levels[next - 1] > (bar(next - 1) ?? -1)) next--;
      let gap = next;
      while (gap > from && levels[gap - 1] <= (bar(gap - 1) ?? -1)) gap--;
      if (to - next >= HOLD && next - gap >= GAP && gap > from + HOLD) to = gap;
    }
    timed.push({ ...word, voiceStart: from === start ? word.start : seconds(from), voiceEnd: to === end ? word.end : seconds(to) });
  }
  return timed;
}

/**
 * Adds the voice times to a transcript file, a list of words or `{ words }`, and returns its words. Undefined when
 * the file holds no timed words.
 */
export async function addVoiceTimes(path, media) {
  const transcript = JSON.parse(readFileSync(path, "utf8"));
  const words = Array.isArray(transcript) ? transcript : transcript?.words;
  const usable = (word) => typeof word?.text === "string" && Number.isFinite(word.start) && Number.isFinite(word.end);
  if (!Array.isArray(words) || words.length === 0 || !words.every(usable)) return undefined;
  const timed = voiceTimes(words, await readLevels(media));
  // Written beside the transcript first, so a stop in the middle leaves the old one whole.
  const next = `${path}.hf${randomBytes(3).toString("hex")}.tmp`;
  writeFileSync(next, JSON.stringify(Array.isArray(transcript) ? timed : { ...transcript, words: timed }, null, 2), { flag: "wx" });
  try {
    renameSync(next, path);
  } catch (error) {
    rmSync(next, { force: true });
    throw error;
  }
  return timed;
}
