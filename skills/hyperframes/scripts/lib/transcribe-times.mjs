// Alpine Reach addition: after `hyperframes transcribe`, every word also gets the time its voice really starts and
// ends (media-use/scripts/lib/voice-times.mjs), and the project remembers the words for the late title note.
import { existsSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { rememberWords } from "./late-titles.mjs";

const NOT_SOUND = /\.(?:json|srt|vtt|txt|md)$/i;
const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile();

/** The sound file and the folder of a transcribe command. */
export function transcribed(args, cwd) {
  const at = args.findIndex((arg) => arg === "--dir" || arg === "-d");
  const inline = args.find((arg) => arg.startsWith("--dir="))?.slice(6);
  const project = resolve(cwd, inline ?? (at === -1 ? "." : args[at + 1]) ?? ".");
  const media = args.slice(args.indexOf("transcribe") + 1).find((arg) => !arg.startsWith("-") && !NOT_SOUND.test(arg) && isFile(resolve(cwd, arg)));
  return { project, media: media && resolve(cwd, media) };
}

/** Adds the times to the transcript this command just wrote. A problem here never takes the transcript away. */
export async function addTimes(args, { cwd = process.cwd(), since, say = console.error }) {
  const { project, media } = transcribed(args, cwd);
  const transcript = [join(project, "assets", "transcript.json"), join(project, "transcript.json")].find((path) => isFile(path) && statSync(path).mtimeMs >= since - 1000);
  if (!media || !transcript) return;
  const times = new URL("../../../media-use/scripts/lib/voice-times.mjs", import.meta.url);
  if (!existsSync(times)) return;
  try {
    const { addVoiceTimes } = await import(times.href);
    const words = await addVoiceTimes(transcript, media);
    if (!words) return;
    // A folder with neither is no video project: nothing extra is left in it.
    if (existsSync(join(project, "index.html")) || transcript.includes(`${sep}assets${sep}`)) rememberWords(project, media, words);
    const moved = words.filter((word) => word.voiceStart !== word.start || word.voiceEnd !== word.end).length;
    if (moved === 0) return;
    say(`Each word also has voiceStart and voiceEnd, measured in the sound: ${moved} of ${words.length} differ from the transcript. Cut and place titles by those.`);
  } catch (error) {
    say(`The transcript is ready, but its times could not be compared with the sound: ${error.message}`);
  }
}
