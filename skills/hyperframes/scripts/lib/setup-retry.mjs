// Alpine Reach addition. HyperFrames tries a download once when an agent runs it, so one dropped
// connection ends the setup. Here the launcher tries again by itself and says what happened.
import "./windows-exe-search.mjs";
import { spawn } from "node:child_process";
import { constants } from "node:os";

export const TRIES = 4;
const WAIT_MS = [3_000, 8_000, 20_000];
const KEEP = 64 * 1024;

// The whole sentence with its version: a project's own text on screen never looks like this.
const BROWSER_FAILED = /Failed to install chrome-headless-shell \d[\d.]*:/;
// Now and then the browser answers before its first page exists. Nothing has run yet, so the command can start over.
const STARTED_TOO_EARLY = /Requesting main frame too early!/;
const START_WAIT_MS = [1_000, 3_000];
// Trying again cannot help with these; the person has to change something first.
const NOT_THE_NETWORK =
  /low disk space|disk (?:is |filled )|ENOSPC|EACCES|EPERM|unsupported platform|not available for Linux ARM|does not exist\. Fix the path|another account|^\W*unknown\b|parakeet (?:runs on|needs)/im;
// HyperFrames says this before it replaces a damaged browser, and then the download starts.
const REPLACING = /^.*re-downloading.*$/gim;
const permanent = ({ code, said }) => code === 2 || NOT_THE_NETWORK.test(said.replace(REPLACING, ""));

/** The command among the arguments: HyperFrames also takes options before it, as in `--json check`. */
export const commandOf = (args) => args.find((arg) => !arg.startsWith("-"));

/** What this command fetches, in words for the person, or undefined when it fetches nothing. */
export function downloadName(args) {
  if (args.includes("--help") || args.includes("-h")) return undefined;
  const [command, action] = args.filter((arg) => !arg.startsWith("-"));
  if (command === "browser" && action === "ensure") return "The video browser";
  if (command === "models" && action === "install") return "The speech engine";
  return undefined;
}

/**
 * Commands that fetch the video browser on their first use and can simply run again. Not `capture`: its first
 * try leaves a folder that says the site blocks browsers, and a second one would write beside it.
 */
export const usesBrowser = (args) => ["render", "check", "snapshot", "keyframes"].includes(commandOf(args));

/**
 * Runs a command, shows its output as it comes and keeps the end of it. With `hold`, its answer (stdout) comes
 * back in `answer` instead, so that a try that broke never prints a second answer or advice nobody needs.
 */
export function run({ command, args, env, cwd }, { hold = false } = {}) {
  return new Promise((resolve, reject) => {
    const inherit = Boolean(process.stdout.isTTY);
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: inherit ? "inherit" : ["inherit", "pipe", "pipe"],
      windowsHide: true,
    });
    let said = "";
    const held = [];
    const keep = (chunk) => (said = (said + chunk).slice(-KEEP));
    for (const name of inherit ? [] : ["stdout", "stderr"]) {
      child[name].on("data", keep);
      if (hold && name === "stdout") {
        child[name].on("data", (chunk) => held.push(chunk));
        continue;
      }
      child[name].pipe(process[name], { end: false });
    }
    let asked = false;
    const stop = (signal) => ((asked = true), child.kill(signal));
    const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
    for (const signal of signals) process.on(signal, stop);
    const done = () => signals.forEach((signal) => process.off(signal, stop));
    child.on("error", (error) => (done(), reject(error)));
    child.on("close", (code, signal) => {
      done();
      resolve({ code: code ?? 128 + (constants.signals[signal] ?? 0), stopped: asked || Boolean(signal) || code === 130 || code === 143, said, answer: Buffer.concat(held) });
    });
  });
}

const show = ({ answer }) => answer?.length && process.stdout.write(answer);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tries a download until it works. Every try starts clean: HyperFrames removes the unfinished file. */
export async function fetchWithRetry(
  what,
  start,
  { say = console.error, wait = pause, tries = TRIES, waits = WAIT_MS, answer = show } = {},
) {
  for (let turn = 1; ; turn++) {
    const result = await start();
    if (result.code === 0) {
      answer(result);
      if (turn > 1) say(`${what} is ready. The download broke ${turn === 2 ? "once" : `${turn - 1} times`} and then finished.`);
      return result;
    }
    if (result.stopped || permanent(result)) return answer(result), result;
    if (turn >= tries) {
      answer(result);
      say(`${what} could not be downloaded after ${tries} tries. Check the internet connection and run the same command again. Nothing broken was left behind.`);
      return result;
    }
    const ms = waits[Math.min(turn, waits.length) - 1];
    say(`The download of ${what[0].toLowerCase()}${what.slice(1)} broke. Trying again from the start in ${Math.round(ms / 1000)} seconds (try ${turn + 1} of ${tries}).`);
    await wait(ms);
  }
}

/** Starts a command again when its browser came up wrong, at most twice: inside a sandbox it never comes up. */
async function startSteady(start, { say = console.error, wait = pause } = {}) {
  for (let turn = 0; ; turn++) {
    const result = await start();
    if (result.code === 0 || result.stopped || !STARTED_TOO_EARLY.test(result.said)) return result;
    if (turn === START_WAIT_MS.length) {
      say(`The video browser did not start properly in ${turn + 1} tries. If this command runs inside a sandbox, run it outside. Otherwise run it again when the computer is less busy.`);
      return result;
    }
    say("The video browser did not start properly. Your command runs again.");
    await wait(START_WAIT_MS[turn]);
  }
}

/** Runs one HyperFrames command, with its downloads repaired. `commandFor` builds the call for given arguments. */
export async function runRepaired(args, commandFor, { start = run, ...options } = {}) {
  const what = downloadName(args);
  if (what) return fetchWithRetry(what, () => start(commandFor(args), { hold: true }), options);
  // A JSON answer and the report of a check are held, so that a repair never leaves two of them.
  const hold = commandOf(args) === "check" || args.some((arg) => arg === "--json" || arg.startsWith("--json="));
  const answer = options.answer ?? show;
  const steady = () => startSteady(() => start(commandFor(args), { hold }), options);
  const first = await steady();
  if (first.code === 0 || first.stopped || !BROWSER_FAILED.test(first.said) || permanent(first))
    return answer(first), first;
  const browser = await fetchWithRetry(
    "The video browser",
    () => start(commandFor(["browser", "ensure"]), { hold: true }),
    { ...options, answer: () => {} },
  );
  if (browser.code !== 0 || browser.stopped) return answer(first), first;
  (options.say ?? console.error)("The download of the video browser had broken. It is here now, so your command runs again.");
  const second = await steady();
  return answer(second), second;
}
