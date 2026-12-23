import assert from "node:assert/strict";
import { test } from "node:test";
import { downloadName, run, runRepaired, usesBrowser } from "./setup-retry.mjs";

const broke = { code: 1, stopped: false, said: "Browser not available: Failed to install chrome-headless-shell 1: aborted" };
const worked = { code: 0, stopped: false, said: "" };
const fetched = { ...worked, said: "Source:  download" };

// Plays the given results in order and records each command and each line for the person.
function play(results) {
  const ran = [];
  const said = [];
  const answers = [];
  const options = {
    start: async (command) => (ran.push(command.join(" ")), results[ran.length - 1]),
    say: (line) => said.push(line),
    wait: async () => {},
    answer: (result) => answers.push(results.indexOf(result)),
  };
  return { ran, said, answers, go: (...args) => runRepaired(args, (each) => each, options) };
}

test("a browser download that breaks finishes by itself and says so", async () => {
  const last = { ...worked };
  const { ran, said, answers, go } = play([broke, broke, last]);
  assert.equal((await go("browser", "ensure")).code, 0);
  assert.deepEqual(answers, [2], "only the last try answers");
  assert.deepEqual(ran, ["browser ensure", "browser ensure", "browser ensure"]);
  assert.match(said[0], /download of the video browser broke\. Trying again from the start/);
  assert.match(said.at(-1), /^The video browser is ready\. The download broke 2 times/);
});

test("it stops after four tries and says what to do", async () => {
  const { ran, said, go } = play([broke, broke, broke, broke, broke]);
  assert.equal((await go("models", "install", "parakeet")).code, 1);
  assert.equal(ran.length, 4);
  assert.match(said.at(-1), /speech engine could not be downloaded after 4 tries\. Check the internet connection/);
});

test("a full disk or a stop by the person is not tried again", async () => {
  for (const end of [
    { ...broke, said: "Low disk space: needs 300 MB" },
    { ...broke, said: "Unknown: models install other" },
    { ...broke, stopped: true },
  ]) {
    const { ran, go } = play([end, worked]);
    assert.notEqual((await go("browser", "ensure")).code, 0);
    assert.equal(ran.length, 1);
  }
});

test("a first render gets the missing browser and then runs again, once", async () => {
  const { ran, answers, go } = play([{ ...broke }, broke, fetched, worked]);
  assert.equal((await go("render", "-o", "out.mp4")).code, 0);
  assert.deepEqual(answers, [3]);
  assert.deepEqual(ran, ["render -o out.mp4", "browser ensure", "browser ensure", "render -o out.mp4"]);
});

const early = { code: 1, stopped: false, said: '"code":"check_runtime_failure","message":"Requesting main frame too early!"' };

test("a browser that starts wrong once gives one clean answer", async () => {
  const { ran, said, answers, go } = play([early, worked]);
  assert.equal((await go("check", "--json")).code, 0);
  assert.equal(ran.length, 2);
  assert.deepEqual(answers, [1]);
  assert.match(said[0], /did not start properly\. Your command runs again/);
});

test("a browser that never starts right ends after three tries and says what to do", async () => {
  const { ran, said, answers, go } = play([{ ...early }, { ...early }, early, worked]);
  assert.equal((await go("check")).code, 1);
  assert.equal(ran.length, 3);
  assert.deepEqual(answers, [2]);
  assert.match(said.at(-1), /in 3 tries\. If this command runs inside a sandbox, run it outside/);
});

test("a render the person stopped or that worked is not started again", async () => {
  for (const end of [{ ...early, stopped: true }, { ...early, code: 0 }]) {
    const { ran, go } = play([end, worked]);
    await go("render");
    assert.equal(ran.length, 1);
  }
});

test("a render that fails for another reason runs once", async () => {
  const { ran, go } = play([{ code: 1, stopped: false, said: "2 lint errors" }, worked]);
  assert.equal((await go("render")).code, 1);
  assert.equal(ran.length, 1);
});

test("words in the project that look like a missing browser never run a command twice", async () => {
  const { ran, answers, go } = play([{ ...broke, said: '"text": "Browser not available"' }, worked]);
  assert.equal((await go("check", "--json")).code, 1);
  assert.deepEqual(ran, ["check --json"]);
  assert.deepEqual(answers, [0]);
});

test("a command runs again when another one finished the download meanwhile", async () => {
  const { ran, go } = play([broke, { ...worked, said: "Source:  cache" }, worked]);
  assert.equal((await go("render")).code, 0);
  assert.equal(ran.length, 3);
});

test("a damaged browser is replaced with the same retries", async () => {
  const warned = "Cached binary missing, not the pinned build, or writable by another account at x: re-downloading...\n";
  const { ran, go } = play([{ ...broke, said: warned + broke.said }, worked]);
  assert.equal((await go("browser", "ensure")).code, 0);
  assert.equal(ran.length, 2);
});

test("only downloads and commands that need the browser are watched", () => {
  assert.equal(downloadName(["browser", "path"]), undefined);
  assert.equal(downloadName(["browser", "ensure", "--help"]), undefined);
  assert.equal(usesBrowser(["preview"]), false);
  assert.equal(usesBrowser(["capture", "https://example.com"]), false);
  assert.equal(usesBrowser(["--json", "check"]), true);
});

test("the answer of a held try comes back and is not printed", async () => {
  const say = `console.log("answer"); console.error("why"); process.exit(1)`;
  const { code, said, answer } = await run({ command: process.execPath, args: ["-e", say] }, { hold: true });
  // In a terminal the output goes straight to the person, so there is nothing to hold.
  if (process.stdout.isTTY) return;
  assert.equal(code, 1);
  assert.equal(String(answer), "answer\n");
  assert.match(said, /why/);
});

test("a command the person stopped counts as stopped, whatever its exit code", async () => {
  const wait = "process.on('SIGTERM', () => process.exit(1)); console.error('up'); setInterval(() => {}, 1000)";
  const going = run({ command: process.execPath, args: ["-e", wait] });
  setTimeout(() => process.emit("SIGTERM", "SIGTERM"), 500);
  assert.equal((await going).stopped, true);
});
