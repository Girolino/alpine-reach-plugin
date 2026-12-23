import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { EDITS, patched } from "./check-additions.mjs";
import { lateTitles, rememberWords, transcriptWords } from "./late-titles.mjs";
import { transcribed } from "./transcribe-times.mjs";

const rect = { left: 10, top: 20, width: 300, height: 80 };
const block = (text, from, to, captions = false) => ({ text, from, to, captions });

// What HyperFrames samples of a film: eight pictures a second of the text blocks on screen.
function film(...blocks) {
  const at = (time) => ({
    time,
    parts: blocks.filter((each) => time >= each.from && time < each.to).map((each) => ({ block: `${each.text}${each.from}`, blockText: each.text, opacity: 1, captions: each.captions, selector: "#t", rect })),
  });
  return [Array.from({ length: 240 }, (_, i) => at(i / 8)), async (time) => at(time)];
}
const said = (text, start) => text.split(" ").map((each, i) => ({ text: each, start: start + i * 0.3, end: start + i * 0.3 + 0.3 }));

function project(html, words, media = "talk.wav") {
  const folder = mkdtempSync(join(tmpdir(), "late-titles-"));
  mkdirSync(join(folder, "assets"));
  writeFileSync(join(folder, "assets", media), "sound");
  writeFileSync(join(folder, "index.html"), html);
  if (words) rememberWords(folder, join(folder, "assets", media), words);
  return folder;
}
async function notes(folder, ...blocks) {
  try {
    return await lateTitles(...film(...blocks), folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
const TALK = '<audio src="assets/talk.wav" data-start="0" data-duration="30"></audio>';

test("a title that comes after its words is noted with both times", async () => {
  const [note, ...others] = await notes(project(TALK, said("we now offer Garden Lighting, all year", 5)), block("Garden  lighting", 6.8, 9));
  assert.equal(others.length, 0);
  assert.equal(note.code, "title_late");
  assert.equal(note.severity, "info");
  assert.equal(note.spokenAt, 5.9);
  assert.ok(Math.abs(note.time - 6.8) < 0.02, `found at ${note.time}`);
  assert.match(note.message, /"Garden lighting" shows up at 6\.8\d s, 0\.9 s after it is said \(5\.90 s\)/);
});

test("titles on time, ahead, long after, with other words or of one short word get no note", async () => {
  const words = said("we now offer garden lighting all year", 5);
  const good = [block("Garden lighting", 6, 8), block("The garden lighting", 4.5, 5), block("Garden lighting", 15, 16), block("Garden design", 7, 8), block("Now", 8, 9), block("Garden", 8, 9)];
  for (const title of good) assert.deepEqual(await notes(project(TALK, words), title), [], title.text + title.from);
});

test("a title that belongs to words said again right after it gets no note", async () => {
  assert.deepEqual(await notes(project(TALK, [...said("garden lighting", 5), ...said("garden lighting", 7)]), block("Garden lighting", 6.6, 8)), []);
});

test("the corrected time of a word counts, not the one from the transcript", async () => {
  const words = said("garden lighting", 5).map((word) => ({ ...word, voiceStart: word.start + 0.35 }));
  assert.deepEqual(await notes(project(TALK, words), block("Garden lighting", 5.5, 8)), []);
});

test("words follow the part of the file each clip plays, and its speed", () => {
  const clips = '<!-- <video src="assets/talk.wav" data-start="0"></video> --><video src="assets/talk.wav" data-start="10" data-media-start="4" data-duration="1" data-playback-rate="2"></video>';
  const folder = project(clips, said("one two three four five six seven eight nine ten", 4));
  copyFileSync(join(folder, "assets/talk.wav"), join(folder, "assets/copy.wav"));
  const film = transcriptWords(folder);
  assert.deepEqual(film.map(({ text, at }) => [text, Math.round(at * 100) / 100]).slice(0, 3), [["one", 10], ["two", 10.15], ["three", 10.3]]);
  assert.equal(film.at(-1).text, "seven", "words after the clip's end are not in the film");
  writeFileSync(join(folder, "index.html"), '<audio src="assets/copy.wav"></audio>');
  assert.equal(transcriptWords(folder).length, 10, "a copy of the file is still known");
  writeFileSync(join(folder, "assets/copy.wav"), "other sound");
  assert.equal(transcriptWords(folder).length, 0, "another sound under the same name is not");
  rmSync(folder, { recursive: true, force: true });
});

test("a video whose sound was detached says its words once, and a muted clip says none", async () => {
  const video = '<video muted src="assets/talk.wav" data-start="0"></video>';
  assert.equal((await notes(project(video + TALK, said("we offer garden lighting now", 5)), block("Offer garden lighting", 7, 9))).length, 1);
  assert.equal((await notes(project(TALK + TALK, said("we offer garden lighting now", 5)), block("Offer garden lighting", 7, 9))).length, 1);
  assert.deepEqual(await notes(project(video, said("garden lighting", 5)), block("Garden lighting", 7, 9)), []);
});

test("a word said twice in one breath, a number and a name with muted in it are read as they are", async () => {
  assert.equal((await notes(project(TALK, said("then bye-bye friends", 5)), block("Bye-bye friends", 7, 9))).length, 1);
  assert.equal((await notes(project(TALK, said("over 1.1 million", 5)), block("1.1 million", 7, 9))).length, 1);
  const named = TALK.replace("<audio", '<audio title="a muted look"');
  assert.equal((await notes(project(named, said("garden lighting", 5)), block("Garden lighting", 7, 9))).length, 1);
});

test("a check that cannot look closer never calls a title on time late", async () => {
  const folder = project(TALK, said("garden lighting", 5));
  const [frames] = film(block("Garden lighting", 5, 8));
  const few = frames.filter((frame) => frame.time < 4.9 || frame.time > 6.2);
  assert.deepEqual(await lateTitles(few, async () => { throw new Error("gone"); }, folder), []);
  rmSync(folder, { recursive: true, force: true });
});

test("names with spaces, signs and accents are found", () => {
  for (const [name, source] of [["take #2 é.wav", "take%20%232%20%C3%A9.wav"], ["a & b.wav", "a &amp; b.wav"], ["100% on.wav", "100% on.wav"]]) {
    const folder = project(`<audio src="assets/${source}" data-playback-start="4" data-media-start="1"></audio>`, said("one two", 5), name);
    assert.deepEqual(transcriptWords(folder).map(({ at }) => Math.round(at * 10) / 10), [1, 1.3], name);
    rmSync(folder, { recursive: true, force: true });
  }
});

test("words are never written through a link", { skip: process.platform === "win32" }, () => {
  const folder = project(TALK);
  const other = project(TALK);
  writeFileSync(join(other, "own.txt"), "mine");
  symlinkSync(other, join(folder, ".hyperframes"));
  assert.throws(() => rememberWords(folder, join(folder, "assets/talk.wav"), []), /is a link/);
  assert.equal(readFileSync(join(other, "own.txt"), "utf8"), "mine");
  for (const each of [folder, other]) rmSync(each, { recursive: true, force: true });
});

test("a transcript that media-use wrote beside the file is found", async () => {
  const folder = project(TALK);
  writeFileSync(join(folder, "assets/talk.transcribe.json"), JSON.stringify({ text: "", words: said("garden lighting", 5) }));
  assert.equal((await notes(folder, block("Garden lighting", 6, 8))).length, 1);
});

test("without a transcript the captions tell the time, with a wider margin", async () => {
  const caption = block("we now offer garden lighting", 5, 7, true);
  const [note] = await notes(project(TALK), caption, block("Garden lighting", 7.5, 9));
  assert.equal(note.wordTimes, "captions");
  assert.match(note.message, /about/);
  assert.deepEqual(await notes(project(TALK), caption, block("Garden lighting", 6.3, 9)), []);
});

test("a HyperFrames file with other code is left exactly as it is", () => {
  assert.equal(patched("export const a = 1;"), "export const a = 1;");
  const [line, better] = EDITS.at(-2);
  assert.equal(patched(`a\n${line}\nb`), `a\n${better}\nb`);
  assert.equal(patched(`${line}${line}`), `${line}${line}`, "a line found twice is not the one we know");
});

test("a transcribe command names its sound and its folder", () => {
  const folder = project(TALK);
  const media = join(folder, "assets/talk.wav");
  assert.deepEqual(transcribed(["transcribe", "assets/talk.wav", "--json"], folder), { project: folder, media });
  assert.deepEqual(transcribed(["transcribe", "--model", "small", media, "--dir", "assets"], folder), { project: join(folder, "assets"), media });
  assert.equal(transcribed(["transcribe", "index.json"], folder).media, undefined);
  rmSync(folder, { recursive: true, force: true });
});
