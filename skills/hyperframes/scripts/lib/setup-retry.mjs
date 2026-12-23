// Alpine Reach addition. HyperFrames tries a download once when an agent runs it, so one dropped
// connection ends the setup. Here the launcher tries again by itself and says what happened.
import "./windows-exe-search.mjs";
import { spawn } from "node:child_process";
import { constants } from "node:os";

export const TRIES = 4;
const WAIT_MS = [3_000, 8_000, 20_000];
const KEEP = 64 * 1024;

const BROWSER_FAILED = /Failed to install chrome-headless-shell|Browser not available/;
// Trying again cannot help with these; the person has to change something first.
const NOT_THE_NETWORK =
  /low disk space|disk (?:is |filled )|ENOSPC|EACCES|EPERM|unsupported platform|not available for Linux ARM|does not exist\. Fix the path|another account|unknown (?:command|model|option)/i;

/** What this command fetches, in words for the person, or undefined when it fetches nothing. */
export function downloadName([command, action, ...rest]) {
  if (rest.includes("--help") || rest.includes("-h")) return undefined;
  if (command === "browser" && action === "ensure") return "The video browser";
  if (command === "models" && action === "install") return "The speech engine";
  return undefined;
}

/** Commands that fetch the video browser on their first use. */
export const usesBrowser = ([command]) => ["render", "check", "snapshot"].includes(command);

/**
 * Runs a command, shows its output as it comes and keeps the end of it. With `hold`, its answer (stdout) comes
 * back in `answer` instead, so that a try that broke never prints a second answer or advice nobody needs.
 */
export function run({ command, args, env, cwd }, { quiet = false, hold = false } = {}) {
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
      // The output of a repair step never mixes with the JSON of the command the person ran.
      child[name].pipe(quiet ? process.stderr : process[name], { end: false });
    }
    const stop = (signal) => child.kill(signal);
    const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
    for (const signal of signals) process.on(signal, stop);
    const done = () => signals.forEach((signal) => process.off(signal, stop));
    child.on("error", (error) => (done(), reject(error)));
    child.on("close", (code, signal) => {
      done();
      resolve({ code: code ?? 128 + (constants.signals[signal] ?? 0), stopped: Boolean(signal), said, answer: Buffer.concat(held) });
    });
  });
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tries a download until it works. Every try starts clean: HyperFrames removes the unfinished file. */
export async function fetchWithRetry(
  what,
  start,
  { say = console.error, wait = pause, tries = TRIES, waits = WAIT_MS } = {},
) {
  for (let turn = 1; ; turn++) {
    const result = await start();
    if (result.code === 0) {
      if (turn > 1) say(`${what} is ready. The download broke ${turn === 2 ? "once" : `${turn - 1} times`} and then finished.`);
      return result;
    }
    if (result.stopped || result.code === 130 || NOT_THE_NETWORK.test(result.said)) return result;
    if (turn >= tries) {
      say(`${what} could not be downloaded after ${tries} tries. Check the internet connection and run the same command again. Nothing broken was left behind.`);
      return result;
    }
    const ms = waits[Math.min(turn, waits.length) - 1];
    say(`The download of ${what[0].toLowerCase()}${what.slice(1)} broke. Trying again from the start in ${Math.round(ms / 1000)} seconds (try ${turn + 1} of ${tries}).`);
    await wait(ms);
  }
}

/** Runs one HyperFrames command, with its downloads repaired. `commandFor` builds the call for given arguments. */
export async function runRepaired(args, commandFor, { start = run, ...options } = {}) {
  const what = downloadName(args);
  if (what) {
    const last = await fetchWithRetry(what, () => start(commandFor(args), { hold: true }), options);
    if (last.answer?.length) process.stdout.write(last.answer);
    return last;
  }
  const first = await start(commandFor(args));
  if (first.code === 0 || first.stopped || !BROWSER_FAILED.test(first.said) || NOT_THE_NETWORK.test(first.said))
    return first;
  const say = options.say ?? console.error;
  say("The video browser was still missing and its download broke. Getting it first, then running your command again.");
  const browser = await fetchWithRetry(
    "The video browser",
    () => start(commandFor(["browser", "ensure"]), { quiet: true }),
    options,
  );
  return browser.code === 0 ? start(commandFor(args)) : browser;
}
