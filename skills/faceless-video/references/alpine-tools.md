# Alpine Reach tools for this skill

Added by Alpine Reach. This skill was written for the Higgsfield CLI. In this plugin every generation, poll, upload and delivery runs on the Alpine Reach tools instead, in the workspace the person is working in (ask once if more than one is approved: `alpine_list_projects`). Generated images and clips land in that workspace's Library on their own.

## Mapping

| Higgsfield call in the original | Alpine Reach equivalent |
| --- | --- |
| `higgsfield account status` | `alpine_get_connection`: the workspace must list `media:generate`. If it does not, `alpine_request_access` and give the person the approval link. |
| `higgsfield model get <model>` | The model tables below. They are the live limits; do not pass other durations, aspects or resolutions. |
| `higgsfield generate cost` | Add up the credit tables below (see Cost). |
| Image models (`gpt_image_2_5` and other image jobs) | `alpine_start_media_job` with `request.kind` `image`. |
| Video models (`minimax_h3`, `gemini_omni_flash_1_1` and other clip jobs) | `alpine_start_media_job` with `request.kind` `video`. |
| `higgsfield generate wait <job_id>` | `alpine_get_media_job` with the returned `generationId`, until it is terminal. |
| Downloading a result URL | `curl -fL -o <file> "<completed asset url>"` from the completed `alpine_get_media_job`. |
| `--image-references <job_id>`, a media parameter with a job ID | The completed output's Library `assetId` in `referenceAssetIds` (image or video) or `startFrameAssetId` (video, `inputMode` `frame`). |
| Uploading a local reference image | `alpine_create_upload`, POST the bytes, then `alpine_import_asset`: it returns the `assetId`. |
| `higgsfield voices list` | `hyperframes tts --list --json` |
| `seed_audio`, `elevenlabs_v4` narration takes | `hyperframes tts` (Kokoro, free, on this machine; see Narration). |
| `higgsfield preset list` / `preset resolve` | No preset service. Use `references/styles.md` and the style list below. |
| `higgsfield upload create final.mp4` | Delivery, below. |
| `sonilo_music` (music bed) | Unavailable. Use a music file the person supplies, or tell them a generated bed is unavailable before paid work and continue without it only if they agree. |
| `seed_audio` song (song mode) | Unavailable: say song mode is unavailable and stop before paid work. |
| `voice_change` (presenter revoice) | Unavailable: say the presenter overlay is unavailable and stop before paid work. |
| `higgsfield-youtube-thumbnail` | An Alpine image job (`kind` `image`) in the thumbnail's aspect. |

Run every `hyperframes` command as `node <PLUGIN_ROOT>/skills/hyperframes/scripts/plugin-cli.mjs <command>` from the project folder ([rules](../../hyperframes/references/plugin-installation.md)).

## Video models

`alpine_start_media_job` `request`: `kind` `video`, `prompt`, `modelId`, `inputMode` (`text`, `frame` with `startFrameAssetId`, or `extend` with `sourceVideoAssetId`), `aspectRatio`, `durationSeconds` (3, 4, 5, 6, 8, 10, 12 or 15, limited per model below), `resolution`, optional `referenceAssetIds`, `negativePrompt`, `generateAudio`, `outputCount` (1 or 2). Credits per output:

| Model | Aspects | Resolution | Credits by duration |
| --- | --- | --- | --- |
| `google/gemini-omni-1.2-flash` (default) | 9:16, 16:9 | 720p | 3s 5, 4s 6, 5s 8, 6s 9, 8s 12, 10s 15, 12s 18, 15s 23 |
| | | 1080p | 3s 7, 4s 9, 5s 12, 6s 14, 8s 18, 10s 23, 12s 27, 15s 34 |
| `bytedance/seedance-2.0` | 16:9, 9:16, 1:1, 4:3, 3:4 | 720p | 4s 18, 5s 20, 8s 25, 10s 30, 12s 36, 15s 45 |
| | | 1080p | 4s 41, 5s 45, 8s 57, 10s 68, 12s 81, 15s 102 |
| `bytedance/seedance-2.0-fast` | 16:9 | 720p | 5s 20, 8s 25, 10s 30 |
| | | 1080p | 5s 45, 8s 57, 10s 68 |
| `klingai/kling-v3.0-t2v` (std) | 16:9, 9:16, 1:1 | 720p | silent: 3s 11, 5s 18, 8s/10s/15s 53 (text clips run 3, 5 or 15 s); with audio: 3s 18, 5s 30, 8s/10s/15s 89. `pro` costs 4/3 more. |
| `heygen/heygen-video-1` | 9:16, 16:9 | 768p | 5s 2, 6s 3, 8s 4, 10s 4, 12s 5, 15s 6; with `referenceAssetIds` 5s 6, 6s 7, 8s 9, 10s 11, 12s 13, 15s 16 |
| | | 1080p | 5s 6, 6s 7, 8s 9, 10s 11, 12s 13, 15s 16; with references 5s 10, 6s 12, 8s 16, 10s 19, 12s 23, 15s 29 |
| `xai/grok-imagine-video` (`extend` only) | 16:9 | 720p | 5s 20 |

Gemini Omni and HeyGen always return their own audio track; keep spoken words out of a background prompt. Gemini Omni accepts up to 6 `referenceAssetIds`, HeyGen 9; only Gemini Omni, Seedance 2.0 and HeyGen take references. Source: `lib/video-generation/video-models.ts` and `video-credit-pricing.ts` (21 credits per provider dollar).

## Image models

`request`: `kind` `image`, `prompt`, `modelIds` (one entry per model; each model is one output set), `aspectRatio` (1:1, 16:9, 9:16, 4:3, 3:4, 4:5), `resolution` (1K, 2K, 4K), optional `outputCount` (1 to 4) and `referenceAssetIds` (up to 6). Models: `gpt-image-2.5-sunburst` (default), `seedream-4.5`, `gemini-3-pro-image`, `flux-kontext-pro`, `flux-kontext-max`, `flux-pro-1.1`, `imagen-4`, `imagen-4-fast`. Credits: 1 per output at 1K or 2K, 6 per output at 4K, times the number of models (`lib/image-credit-pricing.ts`).

## Cost

Before the first paid call, add up the credits of every planned call from the tables above, including the retries the plan allows, and show the person the total and the per-call lines. Ask once. Then pass `maxCredits` equal to that call's quoted cost on every `alpine_start_media_job`, and a fresh `idempotencyKey` per call (reuse the same key only to replay the same call). The completed job's `admittedCredits` is the actual charge; keep it in the job ledger.

If a call is refused with `cost_confirmation_required` or exhausted credits and the refusal carries `requiredCredits` or `remainingCredits`, show those numbers and ask again before any further paid call.

## Polling and downloads

`alpine_start_media_job` returns a queued `imageGenerationId` or `videoGenerationId` and its `admittedCredits`, never a result. Poll `alpine_get_media_job` (`job.kind` and `job.generationId`) until `status` is `completed` or failed; pending or generating is not completed. Never resubmit a job whose provider outcome is unknown. From the completed job keep `outputs[].assetId`, `assets[].previewUrl` (the file URL) and `admittedCredits`, and download that URL with `curl -fL`.

For the picture-story binder, write each completed frame into `results.json` as `{"output_slot": "...", "id": "<output assetId>", "status": "completed", "result_url": "<asset url>", "params": {"medias": [{"data": {"id": "<referenced assetId>"}}]}}`, with one `medias` entry per `referenceAssetIds` value actually sent. The output `assetId` is the job identity here, because Alpine references outputs by `assetId`.

## Narration

`hyperframes tts --list --json` lists the voices. Generate a take with `hyperframes tts --text-file block01.txt --voice <voice id> --output voice01.wav` (add `--lang` for a language the voice prefix does not imply). Keep one voice ID for the whole video. Kokoro speaks every character it is given: send only the spoken line, never a delivery cue or time window. Never change `--speed` to make a take fit; rewrite the text. If `tts` reports that `kokoro-onnx` is not installed, it is a missing dependency: say so, and with the person's agreement install `kokoro-onnx` and `soundfile` into a project virtual environment and point `HYPERFRAMES_PYTHON` at its python.

## Styles

Use `references/styles.md` and these public style names as the catalog: Editorial Motion Graphics, Stickman cartoon, Watercolor Chronicle, Fairy Tale & Myth, Paper Diorama, Pastel Flat 2D, Colorful 3D, Hand Drawn, Poster Vector, Mannequin. Write the chosen style into one stable style description and generate a style key image from it.

## Delivery

Send the final MP4 into the person's workspace as [alpine-delivery.md](../../hyperframes/references/alpine-delivery.md) says (upload, import, attach to a named post), and report its `assetId` and Library link from `alpine_list_assets`.
