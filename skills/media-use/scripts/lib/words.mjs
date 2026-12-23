export function normalizeWords(input) {
  const raw = Array.isArray(input) ? input : Array.isArray(input?.words) ? input.words : [];
  return raw
    .map((w, index) => {
      const text = String(w?.text ?? w?.word ?? "").trim();
      const start = Number(w?.start);
      const end = Number(w?.end);
      if (!text || !Number.isFinite(start) || !Number.isFinite(end)) return null;
      const word = { id: w?.id ?? `w${index}`, text, start, end };
      // Alpine Reach change: the times measured in the sound (voice-times.mjs) stay with the word.
      if (Number.isFinite(w?.voiceStart) && Number.isFinite(w?.voiceEnd))
        Object.assign(word, { voiceStart: w.voiceStart, voiceEnd: w.voiceEnd });
      return word;
    })
    .filter(Boolean);
}

export function wordListsFromMediaMeta(input) {
  if (Array.isArray(input) || Array.isArray(input?.words)) return [normalizeWords(input)];
  if (!Array.isArray(input?.voices)) return [];
  return input.voices.map((voice) => normalizeWords(voice));
}
