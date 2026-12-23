import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { compileCutList } from "./cutlist.mjs";
import { addVoiceTimes, voiceTimes } from "./voice-times.mjs";

// Levels of a made-up recording: quiet at 20 dB, voice at 60 dB between the given seconds.
function sound(length, ...voices) {
  const levels = new Array(Math.round(length * 100)).fill(20);
  for (const [from, to] of voices) levels.fill(60, Math.round(from * 100), Math.round(to * 100));
  return levels;
}
const word = (text, start, end) => ({ text, start, end });
const near = (value, wanted, message) => assert.ok(Math.abs(value - wanted) <= 0.02, `${message}: ${value}, wanted ${wanted}`);

test("a word that starts before the voice and one that runs on into the quiet get their real times", () => {
  const words = [word("Hello", 0.64, 1.3), word("there.", 1.3, 4), word("Next", 4, 4.5)];
  const timed = voiceTimes(words, sound(5, [1, 1.7], [4.2, 4.5]));
  near(timed[0].voiceStart, 1, "the start waits for the voice");
  near(timed[1].voiceEnd, 1.7, "the end stops with the voice");
  near(timed[2].voiceStart, 4.2, "the next sentence too");
  assert.deepEqual(timed.map(({ text, start, end }) => ({ text, start, end })), words, "the transcript's own times stay");
});

test("a word whose voice begins before its time is not cut into", () => {
  const [first] = voiceTimes([word("Hello", 1.1, 1.6)], sound(3, [1, 1.6]));
  near(first.voiceStart, 1, "the start goes back to the voice");
});

test("a tick in the quiet is not a voice", () => {
  const levels = sound(4, [1, 1.7]);
  levels[70] = 45;
  const [first] = voiceTimes([word("Hello", 0.6, 1.7)], levels);
  near(first.voiceStart, 1, "the start passes over the tick");
});

test("sound without any quiet leaves every time as it was", () => {
  const timed = voiceTimes([word("over", 0.4, 0.9), word("music", 0.9, 1.4)], new Array(300).fill(55));
  assert.deepEqual(timed.map((each) => [each.voiceStart, each.voiceEnd]), [[0.4, 0.9], [0.9, 1.4]]);
});

test("a cut keeps the voice and drops the silence the transcript put into the words", () => {
  const words = voiceTimes([word("One.", 0, 3), word("um,", 3, 3.5), word("Two.", 3.7, 6)], sound(6, [0.1, 0.8], [3.2, 3.5], [3.9, 4.4]));
  const kept = compileCutList(words, { removeFillers: "um", cutSilence: "0.5" });
  assert.equal(kept.length, 2);
  near(kept[0].end, 0.95, "the first part ends shortly after its voice");
  near(kept[1].start, 3.82, "the second part opens with its voice");
  near(kept[1].end, 4.55, "the last word does not drag its silence along");
});

test("a removed word leaves a long pause after it alone", () => {
  const words = voiceTimes([word("One", 0, 0.5), word("um,", 0.6, 1), word("Two.", 4, 4.5)], sound(5, [0, 0.5], [0.6, 1], [4, 4.5]));
  near(compileCutList(words, { removeWords: "1" })[1].start, 1, "the pause is still there");
});

test("a transcript without measured times is cut as before", () => {
  const kept = compileCutList([word("One", 0, 0.5), word("um", 0.6, 1), word("Two", 2, 2.5)], { removeFillers: "um", cutSilence: "0.5" });
  assert.deepEqual(kept, [{ start: 0, end: 0.6 }, { start: 1, end: 1.15 }, { start: 1.85, end: 2.5 }].filter((part) => part.end - part.start >= 0.2));
});

const ffmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
test("both kinds of transcript file keep their shape and gain the times", { skip: !ffmpeg }, async () => {
  const folder = mkdtempSync(join(tmpdir(), "voice-times-"));
  try {
    const wav = join(folder, "tone.wav");
    const made = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=440:duration=1", "-af", "adelay=1000,apad=pad_dur=1", wav]);
    assert.equal(made.status, 0, String(made.stderr));
    for (const shape of [(words) => words, (words) => ({ text: "Hello", words })]) {
      const path = join(folder, "transcript.json");
      writeFileSync(path, JSON.stringify(shape([word("Hello", 0.7, 3)])));
      const [timed] = await addVoiceTimes(path, wav);
      near(timed.voiceStart, 1, "start");
      near(timed.voiceEnd, 2, "end");
      assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), shape([timed]));
    }
    writeFileSync(join(folder, "transcript.json"), "[]");
    assert.equal(await addVoiceTimes(join(folder, "transcript.json"), wav), undefined);
    assert.deepEqual(readdirSync(folder).sort(), ["tone.wav", "transcript.json"], "no temporary file stays");
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
