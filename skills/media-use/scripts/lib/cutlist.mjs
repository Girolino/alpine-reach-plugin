import { normalizeWords } from "./words.mjs";

const MIN_SEGMENT_SECONDS = 0.2;
const SILENCE_PAD_SECONDS = 0.15;
// Alpine Reach change: with times measured in the sound, a kept part starts this close to the voice.
const VOICE_LEAD_SECONDS = 0.08;
// A longer quiet after a removed word is a pause of its own and stays.
const PAUSE_SECONDS = 1;

export function compileCutList(transcript, opts = {}) {
  const words = normalizeWords(transcript);
  if (opts.keep != null && hasRemovalSource(opts)) {
    throw new Error("--keep is mutually exclusive with removal options");
  }

  if (opts.keep != null) {
    const duration = durationFrom(words, opts);
    const ranges = parseTimeRanges(opts.keep);
    return finalizeKept(duration != null ? clampRanges(ranges, duration) : ranges);
  }

  const duration = durationFrom(words, opts);
  if (!duration) return [];

  const removals = [
    ...parseTimeRanges(opts.remove),
    ...wordIndexRanges(words, opts.removeWords),
    ...fillerRanges(words, opts.removeFillers),
    ...silenceRanges(words, opts.cutSilence),
  ];
  const mergedRemovals = mergeRanges(clampRanges(removals, duration));
  return finalizeKept(invertRanges(mergedRemovals, duration));
}

// Alpine Reach addition: the words that stay, in the time of the cut file. `lengths` are the real lengths of
// the kept parts, which end on whole frames.
export function wordsAfterCut(transcript, segments, lengths) {
  const words = normalizeWords(transcript);
  let passed = 0;
  return segments.flatMap(({ start, end }, i) => {
    const move = (time) => round3(passed + Math.min(Math.max(time, start), end) - start);
    const kept = words
      .filter((word) => {
        const middle = ((word.voiceStart ?? word.start) + (word.voiceEnd ?? word.end)) / 2;
        return middle >= start && middle < end;
      })
      .map(({ id: _id, text, ...times }) => ({
        text,
        ...Object.fromEntries(Object.entries(times).map(([name, time]) => [name, move(time)])),
      }));
    passed += lengths[i];
    return kept;
  });
}

function hasRemovalSource(opts) {
  return (
    opts.remove != null ||
    opts.removeWords != null ||
    opts.removeFillers != null ||
    opts.cutSilence != null
  );
}

function durationFrom(words, opts) {
  const explicit = Number(opts.duration ?? opts.totalDuration);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const last = words.at(-1);
  if (!last || !Number.isFinite(last.end) || last.end <= 0) return null;
  return Math.max(last.end, last.voiceEnd ?? 0);
}

function parseTimeRanges(value) {
  if (value == null || value === false || value === "") return [];
  if (typeof value === "string") {
    return value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map(parseRangeString);
  }
  if (!Array.isArray(value)) throw new Error("range list must be a string or array");
  return value.map((range) => {
    if (Array.isArray(range)) return cleanRange(Number(range[0]), Number(range[1]));
    return cleanRange(Number(range?.start), Number(range?.end));
  });
}

function parseRangeString(value) {
  const match = value.match(/^([0-9]*\.?[0-9]+)\s*-\s*([0-9]*\.?[0-9]+)$/);
  if (!match) throw new Error(`invalid range: ${value}`);
  return cleanRange(Number(match[1]), Number(match[2]));
}

function cleanRange(start, end) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new Error("range start/end must be finite numbers");
  }
  if (end < start) throw new Error(`range end ${end} is before start ${start}`);
  return { start, end };
}

function wordIndexRanges(words, value) {
  if (value == null || value === false || value === "") return [];
  const ranges = typeof value === "string" ? value.split(",") : value;
  if (!Array.isArray(ranges)) throw new Error("--remove-words must be a string or array");
  return ranges
    .map((range) => (typeof range === "string" ? range.trim() : range))
    .filter(Boolean)
    .map((range) => {
      const [first, last = first] =
        typeof range === "string" ? range.split("-").map((n) => n.trim()) : range;
      const startIndex = Number(first);
      const endIndex = Number(last);
      if (!Number.isInteger(startIndex) || !Number.isInteger(endIndex)) {
        throw new Error(`invalid word range: ${range}`);
      }
      if (startIndex < 0 || endIndex < startIndex || endIndex >= words.length) {
        throw new Error(`word range out of bounds: ${range}`);
      }
      return wordRange(words, startIndex, endIndex);
    });
}

function fillerRanges(words, value) {
  if (value == null || value === false || value === "") return [];
  const fillers = Array.isArray(value)
    ? value
    : String(value)
        .split(",")
        .map((s) => s.trim());
  const set = new Set(fillers.filter(Boolean).map(bareToken));
  if (set.size === 0) return [];
  // Whisper emits words with attached punctuation and arbitrary case
  // ("UM," / "Um."), so compare bare tokens.
  return words.flatMap((word, index) =>
    set.has(bareToken(word.text)) ? [wordRange(words, index, index)] : [],
  );
}

// The time to remove for these words. With times measured in the sound it runs up to the next voice, so
// the kept part after it does not open with the silence the transcript put into the removed words.
function wordRange(words, first, last) {
  const [from, to, next] = [words[first], words[last], words[last + 1]];
  if (from.voiceStart === undefined || to.voiceEnd === undefined) return { start: from.start, end: to.end };
  const start = Math.max(Math.min(from.start, from.voiceStart), words[first - 1]?.voiceEnd ?? 0);
  if (next?.voiceStart === undefined) return { start, end: Math.max(to.end, to.voiceEnd) };
  const quiet = Math.max(0, next.voiceStart - to.voiceEnd);
  if (quiet > PAUSE_SECONDS) return { start, end: to.voiceEnd };
  return { start, end: next.voiceStart - Math.min(VOICE_LEAD_SECONDS, quiet / 2) };
}

function bareToken(text) {
  return String(text)
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function silenceRanges(words, value) {
  if (value == null || value === false || value === "") return [];
  const threshold = Number(value);
  if (!Number.isFinite(threshold) || threshold <= 0) {
    throw new Error("--cut-silence must be a positive number");
  }
  const ranges = [];
  for (let i = 0; i < words.length - 1; i++) {
    const current = words[i];
    const next = words[i + 1];
    const measured = current.voiceEnd !== undefined && next.voiceStart !== undefined;
    const quietFrom = measured ? current.voiceEnd : current.end;
    const quietTo = measured ? next.voiceStart : next.start;
    if (quietTo - quietFrom <= threshold) continue;
    const start = quietFrom + SILENCE_PAD_SECONDS;
    const end = quietTo - (measured ? VOICE_LEAD_SECONDS : SILENCE_PAD_SECONDS);
    if (end > start) ranges.push({ start, end });
  }
  // The quiet before the first word, and the quiet the transcript lets the last word run on into.
  const first = words[0];
  // The same time in both means that nothing was measured there: it can be music or an action.
  if (first?.voiceStart !== first?.start && first?.voiceStart > threshold) ranges.push({ start: 0, end: first.voiceStart - VOICE_LEAD_SECONDS });
  const last = words.at(-1);
  if (last?.voiceEnd !== undefined && last.end - last.voiceEnd > threshold)
    ranges.push({ start: last.voiceEnd + SILENCE_PAD_SECONDS, end: last.end });
  return ranges;
}

function clampRanges(ranges, duration) {
  return ranges
    .map((range) => ({
      start: Math.max(0, Math.min(duration, range.start)),
      end: Math.max(0, Math.min(duration, range.end)),
    }))
    .filter((range) => range.end > range.start);
}

function mergeRanges(ranges) {
  const sorted = ranges
    .map((range) => ({ start: round6(range.start), end: round6(range.end) }))
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const merged = [];
  for (const range of sorted) {
    const prev = merged.at(-1);
    if (prev && range.start <= prev.end) {
      prev.end = Math.max(prev.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

function invertRanges(removals, duration) {
  const kept = [];
  let cursor = 0;
  for (const range of removals) {
    if (range.start > cursor) kept.push({ start: cursor, end: range.start });
    cursor = Math.max(cursor, range.end);
  }
  if (cursor < duration) kept.push({ start: cursor, end: duration });
  return kept;
}

// Range bounds are rounded only to shed float noise, never to the millisecond:
// these values become ffmpeg's -ss/-to, where a millisecond is wide enough to
// step a boundary onto the next frame at 29.97/30/60 fps.
function finalizeKept(ranges) {
  return mergeRanges(ranges)
    .map((range) => ({ start: round6(range.start), end: round6(range.end) }))
    .filter((range) => round3(range.end - range.start) >= MIN_SEGMENT_SECONDS);
}

function round6(n) {
  return Math.round(Number(n) * 1e6) / 1e6;
}

function round3(n) {
  return Math.round(Number(n) * 1000) / 1000;
}
