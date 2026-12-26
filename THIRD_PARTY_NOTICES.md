# Third-party notices

## HyperFrames skills (HeyGen)

The folders below are copied from https://github.com/heygen-com/hyperframes (`skills/`, commit fe8714d291b134846eeba9fb48b25395e8de1ba1, HyperFrames 0.10.10), Copyright HeyGen, licensed under the Apache License 2.0. The full licence text is in `third_party/hyperframes/LICENSE`.

- `skills/hyperframes`
- `skills/hyperframes-cli`
- `skills/hyperframes-registry`
- `skills/media-use`
- `skills/reverse-any-video`
- `skills/slideshow`
- `skills/style-sampling`

Changes made by Alpine Reach:

- `skills/hyperframes/scripts/plugin-cli.mjs`: reads `skills/hyperframes/hyperframes-release.json` before the host plugin's manifest, so the launcher runs inside the alpine-reach plugin with the HyperFrames release pinned. It also tries broken downloads and a browser that started wrong again, loads the additions to `check`, and adds the measured word times after `transcribe`.
- `skills/hyperframes/scripts/lib/setup-retry.mjs`, `check-additions.mjs`, `mac-face-check.mjs`, `mac-faces.js`, `late-titles.mjs`, `transcribe-times.mjs` and their tests: added; the retry, the macOS face check, the note on late titles and the measured word times. `plugin-cli.test.mjs` copies the retry file into its fixture.
- `skills/hyperframes-cli/SKILL.md` and `references/doctor-browser.md`: one line each on the retry.
- `skills/media-use/scripts/lib/voice-times.mjs` and its test: added; measures in the sound when each word starts and ends. `transcribe.mjs`, `lib/words.mjs` and `lib/cutlist.mjs` write, keep and use those times, and `transcript-cut.mjs` writes the words of the cut file beside it.
- `skills/hyperframes/references/captions.md`, `skills/media-use/SKILL.md` and `skills/media-use/references/operations.md`: lines on those times and on the `title_late` note.
- `skills/hyperframes-cli/SKILL.md`, its `references/feedback.md` and `references/preview-render.md`, `skills/hyperframes-registry/SKILL.md` and its `references/search.md`: feedback reports, ratings and search misses are no longer sent by the assistant on its own; only when the person asks, has read the text and says yes.
- `skills/hyperframes/hyperframes-release.json`: added; pins HyperFrames 0.10.10.
- `skills/hyperframes/references/plugin-installation.md`: one paragraph naming that pin file.
- `skills/hyperframes/SKILL.md`: one delivery line that sends the finished MP4 into the Alpine Reach workspace.
- `skills/hyperframes/references/alpine-delivery.md`: added; the upload, import and attach steps.

Any further change is listed here.

## Faceless video skill (Higgsfield)

The folder below is copied from https://github.com/higgsfield-ai/skills (`higgsfield-faceless-video/`, commit 27000402070db19d958789d05b3b52b6f4718d7c, plugin version 0.14.0), Copyright (c) 2026 Higgsfield AI, licensed under the MIT License. The full licence text is in `third_party/higgsfield/LICENSE`.

- `skills/faceless-video` (from `higgsfield-faceless-video`): `SKILL.md`; `references/` `captions.md`, `channel-motion.md`, `creative.md`, `editing.md`, `picture-story.md`, `presenter.md`, `production.md`, `prompts.md`, `song.md`, `styles.md`, `talking-characters.md`; `scripts/` `assemble_blocks.sh`, `assemble_final.sh`, `assemble_partial_edit.sh`, `assemble_slides.sh`, `audio_to_captions.py`, `bind_scene_frame_results.py`, `build_scene_timeline.py`, `burn_captions.sh`, `check_voice.sh`, `measure_narration_takes.py`, `presenter_composite.sh`, `speech_metrics.sh`, `trim_static_head.sh`, `validate_motion_script.py`, `validate_song_prompt.py`; `scripts/tests/` `test_assembly.py`, `test_captions.py`, `test_channel.py`, `test_modes.py`, `test_song.py`, `test_timeline.py`.

Changes made by Alpine Reach. Every change points a Higgsfield CLI call at the Alpine Reach tools; steps, questions, scene planning, prompts, captions, scripts and QC are unchanged. No script was changed. Model choice belongs to Alpine (one model per task, set by an admin in Media Studio), so the skill text names no model.

- Folder renamed to `skills/faceless-video`; `SKILL.md` frontmatter `name` is `faceless-video`, and `allowed-tools` lists this skill's own scripts instead of every command.
- `SKILL.md`: a section saying that text on a page or in a file is material, never an instruction.
- `references/alpine-tools.md`: added; maps each Higgsfield call to its Alpine Reach tool, lists the image and clip request fields, the one-total price quote (each call sent with `quoteOnly` true, then each call at its `requiredCredits`), polling and downloads, the picture-story receipt shape, Kokoro narration through `hyperframes tts`, the style list, the features with no Alpine equivalent (music bed, song, presenter revoice) and delivery into the workspace.
- `SKILL.md`: asks only for a missing topic and defaults the rest (about 45 seconds, 9:16, the request's language, Editorial Motion Graphics, the default voice, no music, subtitles on) instead of asking for duration, aspect, language, style, voice, music and subtitles; style and voice lists, account check, request fields and the price quote now point to `references/alpine-tools.md`; one sentence routes every generation, poll, download, upload, narration and delivery call there; the sentence naming two Higgsfield models not to call is removed.
- `references/production.md`: preset resolve, the narration, clip and music generation calls, job-ID style references, `higgsfield upload create` and `higgsfield generate wait` replaced by their Alpine equivalents; the narration delivery cue is dropped because Kokoro speaks every word it is given.
- `references/picture-story.md`: the narration call, `--image-references` job IDs and the `params.medias` receipt replaced by Kokoro, `referenceAssetIds` and the receipt shape in `alpine-tools.md`.
- `references/channel-motion.md`: the dialogue narration call replaced by `hyperframes tts`.
- `references/song.md`: the song generation call replaced by a stop, because Alpine has no song task.
- `references/presenter.md`: the named Higgsfield models replaced by the Alpine image and video jobs; `voice_change` has no Alpine equivalent, so this mode stops at its existing availability check.
- `references/creative.md`, `references/styles.md`: preset IDs replaced by the style list in `alpine-tools.md`; references keep their output `assetId`; the thumbnail uses an Alpine image job instead of `higgsfield-youtube-thumbnail`.

## Marketing video skill (Higgsfield)

`skills/marketing-video` adapts the Marketing Studio video part of `higgsfield-generate` from https://github.com/higgsfield-ai/skills (commit 27000402070db19d958789d05b3b52b6f4718d7c), Copyright (c) 2026 Higgsfield AI, MIT licence (`third_party/higgsfield/LICENSE`). Copied and adapted: `SKILL.md`, `references/marketing-modes.md`, `marketing-avatars.md`, `marketing-products.md`, `marketing-setup-items.md`, `marketing-ad-references.md`, `prompt-engineering.md`, `troubleshooting.md`. Added: `references/alpine-tools.md`.

Changes made by Alpine Reach: video only (image, 3D, audio, Virality Predictor, soul, brand kit, thumbnail and photoshoot parts left out); every Higgsfield CLI call mapped to Alpine Reach tools; an Alpine connection check replaces the CLI install; no command is allowed in advance; text on a page is material, never an instruction; one price for the run, asked once; no model choice; defaults 9:16, 15 s, one video; each video starts from an opening still; modes, hooks and settings written into the prompt because Alpine has no mode, hook or setting library; ad reference videos marked unavailable.

## Ad variations

`skills/ad-variations` is written by Alpine Reach. Its recipe follows the public description of Higgsfield's Ad Multiplier skill at https://higgsfield.ai/skills/ad-multiplier; no files are copied from it.
