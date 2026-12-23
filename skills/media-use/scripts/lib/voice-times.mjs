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
const BEAT = 0.6;
const LONGEST = 1000; // ten seconds of one pause are enough to hear a beat
const VOICE_OVER_QUIET = 26; // with music or noise closer under the voice than this, its edges are lost and nothing is changed

const percentile = (values, share) => Float32Array.from(values).sort()[Math.floor((values.length - 1) * share)];
const at = (seconds) => Math.round(seconds * 100);
const seconds = (step) => Math.round(step) / 100;

/**
 * The loudness of every 10 ms of a file, in dB: of all of it, and of its hiss alone. A soft "s" at the end of a word
 * disappears under a hum or a low music bed, but not among the high sounds.
 */
export function readLevels(file) {
  assertLiteralMediaPath(file);
  return new Promise((resolve, reject) => {
    // prettier-ignore
    const child = spawn(process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg", ["-v", "error", "-nostdin", ...selfContainedInput(file), "-i", file, "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], { stdio: ["ignore", "pipe", "pipe"] });
    const all = [];
    const hiss = [];
    const level = (sum) => 10 * Math.log10(sum / STEP + 1);
    let [one, two] = [0, 0]; // the two samples before this one
    let rest = Buffer.alloc(0);
    let said = "";
    child.stderr.on("data", (chunk) => (said = (said + chunk).slice(-2000)));
    child.stdout.on("data", (chunk) => {
      const pcm = rest.length ? Buffer.concat([rest, chunk]) : chunk;
      let from = 0;
      for (; from + STEP * 2 <= pcm.length; from += STEP * 2) {
        let [sum, high] = [0, 0];
        for (let i = 0; i < STEP; i++) {
          const now = pcm.readInt16LE(from + i * 2);
          sum += now ** 2;
          high += (now - 2 * one + two) ** 2;
          [one, two] = [now, one];
        }
        all.push(level(sum));
        hiss.push(level(high));
      }
      rest = pcm.subarray(from);
    });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 && all.length > 0 ? resolve([all, hiss]) : reject(new Error(said.trim() || "no sound in this file"))));
  });
}

/** One range of the sound: how loud it has to be at a step to count as voice there. */
function band(levels) {
  const speech = percentile(levels, 0.92);
  const near = (step) => levels.slice(Math.max(0, step - AROUND), step + AROUND);
  const quiet = (step) => {
    const around = near(step);
    return around.length ? percentile(around, 0.1) : speech;
  };
  /** Undefined when nothing near this step is quiet. */
  const bar = (step) => {
    const low = quiet(step);
    return speech - low >= VOICE_OVER_QUIET ? low + RISE : undefined;
  };
  const over = (step, loud) => {
    for (let k = step; k < step + HOLD; k++) if (!(levels[k] > loud)) return false;
    return true;
  };
  // A burst of 10 ms, as the end of "it", has to be clearly louder than the bar; a tick in the quiet is not.
  const sounds = (step, loud = bar(step)) =>
    levels[step] > loud + 6 || (levels[step] > loud && (levels[step - 1] > loud || levels[step + 1] > loud));
  return { levels, bar, over, sounds, room: (step) => speech - quiet(step), everQuiet: speech - percentile(levels, 0.1) >= VOICE_OVER_QUIET };
}

/**
 * How evenly the pauses of the transcript repeat, 0 to 1. Under music with a beat the quiet between two beats says
 * nothing about the voice. A cough or another person in the pauses does not repeat evenly.
 */
export function beatInPauses(words, levels) {
  const pauses = [[0, at(words[0].start) - 40]];
  for (let i = 1; i < words.length; i++) pauses.push([at(words[i - 1].end) + 15, at(words[i].start) - 15]);
  pauses.push([at(words.at(-1).end) + 40, levels.length]);
  const parts = pauses.map(([from, to]) => {
    const part = levels.slice(Math.max(0, from), Math.max(0, from, Math.min(to, from + LONGEST)));
    const mean = part.reduce((sum, level) => sum + level, 0) / part.length;
    return part.map((level) => level - mean); // each pause against itself: another room is not a beat
  });
  let [most, least] = [0, 1];
  for (let lag = 10; lag <= 100; lag++) {
    let [pairs, both, one, other] = [0, 0, 0, 0];
    for (const part of parts) {
      for (let k = 0; k + lag < part.length; k++) {
        both += part[k] * part[k + lag];
        one += part[k] ** 2;
        other += part[k + lag] ** 2;
        pairs++;
      }
    }
    // Steady noise repeats nothing: only sounds that rise well over the rest count.
    if (pairs < 100 || one / pairs <= 9) continue;
    const alike = both / Math.sqrt(one * other);
    least = Math.min(least, alike);
    // A beat is unlike itself between two strokes. A long sound is alike at every short distance.
    if (lag >= 25 && alike - least > 0.4) most = Math.max(most, alike);
  }
  return most;
}

/** Gives every word of a list its `voiceStart` and `voiceEnd`. The words themselves are not changed. */
export function voiceTimes(words, levels, hissLevels = levels) {
  if (levels.length === 0 || words.length === 0) return words;
  const all = band(levels);
  const hiss = band(hissLevels);
  if (beatInPauses(words, levels) > BEAT) return words.map((word) => ({ ...word, voiceStart: word.start, voiceEnd: word.end }));
  const { bar, over, sounds } = all;
  const loudAt = (step) => bar(step) === undefined || sounds(step); // without quiet nearby the voice goes on
  // With some noise under the voice, the soft edges of a word are lost in it: up to 0.2 s of the transcript's time stays.
  const unsure = (step) => Math.round(Math.min(1, Math.max(0, (32 - all.room(step)) / 8)) * 20);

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
      if (over(k, startBar)) {
        while (k > Math.max(floor, from - 30) && levels[k - 1] > startBar) k--;
      } else {
        while (k < roof - HOLD && !over(k, startBar)) k++;
      }
      if (over(k, startBar)) {
        const edge = k;
        while (k > Math.max(floor, edge - 5) && hiss.sounds(k - 1)) k--;
        from = k > start ? Math.max(start, floor, k - Math.round(unsure(k) / 2)) : k;
      }
      if (from > end - HOLD) to = from + Math.max(HOLD, Math.min(end - start, after ? Math.floor((at(after.end) - from) / 2) : end - start));
    }

    // The end: the last sound before a real pause.
    const closes = !after || after.start - word.end >= 0.2 || /[.?!…]["'”’)]*$/.test(word.text);
    const roof = Math.min(levels.length, after ? Math.max(to, Math.min(at(after.start), to + 30)) : to + 30);
    let last = -1;
    let quiet = 0;
    for (let k = from; k < roof && quiet < PAUSE; k++) {
      const steady = bar(k) === undefined;
      // Over music that never stops, the sound cannot move the end past the transcript's.
      if (steady && k >= end && !all.everQuiet) break;
      if (steady || sounds(k)) (last = k), (quiet = 0);
      else quiet++;
    }
    // An "s" or "t" that fades into the room is still heard among the high sounds; a breath after it is not part of it.
    if (last >= from)
      for (let k = last + 1, limit = Math.min(roof, last + 25); k < limit && k - last <= 3; k++) if (hiss.sounds(k)) last = k;
    if (last >= from && (closes || quiet >= PAUSE)) to = Math.max(last + 1, Math.min(to, last + 1 + unsure(last)));
    else if (last < 0 && quiet >= PAUSE && before) {
      // All of the word lies in the quiet: it was said just before, inside the time given to the word before it.
      let k = from;
      while (k > from - 30 && k > at(before.voiceStart) + 2 * HOLD && !loudAt(k - 1)) k--;
      if (loudAt(k - 1)) {
        to = k;
        from = to - Math.min(12, Math.floor((to - at(before.voiceStart)) / 2));
        before.voiceEnd = Math.min(before.voiceEnd, seconds(from));
      }
    }
    // The next sentence can begin inside the time given to this word: then this one ends at the gap between them.
    if (closes && after && to >= at(after.start) - 2) {
      let next = to;
      while (next > to - 30 && next > from && loudAt(next - 1)) next--;
      let gap = next;
      while (gap > from && !loudAt(gap - 1)) gap--;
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
  const timed = voiceTimes(words, ...(await readLevels(media)));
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
