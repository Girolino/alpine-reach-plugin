# Alpine Reach tools for this skill

Added by Alpine Reach. This skill was written for the Higgsfield CLI. In this plugin every generation, poll, upload and delivery runs on the Alpine Reach tools instead, in the workspace the person is working in (ask once if more than one is approved: `alpine_list_projects`). Generated images and clips land in that workspace's Library on their own.

You ask Alpine for an image or a video; Alpine picks the model. Each task has one model, set by an admin in Alpine's Media Studio. Never choose or name a model. If the person asks for a specific model, tell them models are chosen in Alpine's Media Studio.

## Mapping

| Higgsfield call in the original | Alpine Reach equivalent |
| --- | --- |
| `higgsfield account status` | `alpine_get_connection`: the workspace must list `media:generate`. If it does not, `alpine_request_access` and give the person the approval link. |
| `higgsfield model get <model>` | Nothing to inspect. Send the request fields below; read the aspect and duration actually used from `alpine_get_media_job`. |
| `higgsfield generate cost` | The price quote in Cost, below. |
| An image generation | `alpine_start_media_job` with `request.kind` `image`. |
| A clip generation | `alpine_start_media_job` with `request.kind` `video`. |
| `higgsfield generate wait <job_id>` | `alpine_get_media_job` with the returned generation ID, until it is terminal. |
| Downloading a result URL | `curl -fL -o <file> "<file url>"` from the completed `alpine_get_media_job`. |
| `--image-references <job_id>`, a media parameter with a job ID | The completed output's Library `assetId` in `referenceAssetIds`, or `startFrameAssetId` for a clip that animates that image. |
| Uploading a local reference image | `alpine_create_upload`, POST the bytes, then `alpine_import_asset`: it returns the `assetId`. |
| `higgsfield voices list` | `hyperframes tts --list --json` |
| A narration or dialogue take | `hyperframes tts` (Kokoro, free, on this machine; see Narration). |
| `higgsfield preset list` / `preset resolve` | No preset service. Use `references/styles.md` and the style list below. |
| `higgsfield upload create final.mp4` | Delivery, below. |
| A generated music bed | Unavailable. Use a music file the person supplies, or tell them a generated bed is unavailable before paid work and continue without it only if they agree. |
| A generated song (song mode) | Unavailable: say song mode is unavailable and stop before paid work. |
| `voice_change` (presenter revoice) | Unavailable: say the presenter overlay is unavailable and stop before paid work. |
| `higgsfield-youtube-thumbnail` | An Alpine image job in the thumbnail's aspect. |

Run every `hyperframes` command as `node <PLUGIN_ROOT>/skills/hyperframes/scripts/plugin-cli.mjs <command>` from the project folder ([rules](../../hyperframes/references/plugin-installation.md)).

## Requests

A clip: `kind` `video`, `prompt`, and what to attach: nothing (or `referenceAssetIds`, up to 6) makes the clip from the prompt; `startFrameAssetId` animates that still; `sourceVideoAssetId` edits or remakes that video by the prompt, which can cite it as [Video 1]. Never send `referenceAssetIds` together with `startFrameAssetId`: mixed inputs the task cannot use are refused, not dropped. Optional `endFrameAssetId` (only with a start frame the person supplies a last frame for), `aspectRatio` (1:1, 16:9, 9:16, 4:3, 3:4, 4:5) and `durationSeconds` (1 to 60). Omit them for the defaults (vertical 9:16); a value the task cannot do is adjusted, and `alpine_get_media_job` reports what was used. A clip can come back with its own audio track: keep spoken words out of a background prompt.

An image: `kind` `image`, `prompt`, `aspectRatio` (1:1, 16:9, 9:16, 4:3, 3:4, 4:5), optional `referenceAssetIds` (up to 6). One image per job.

Send no other request field: a model, resolution, input mode, output count, audio switch or negative prompt is refused as `invalid_input`.

## Cost

Price the whole run before any paid call, as one number:

1. For each planned call, send the same `alpine_start_media_job` command with `quoteOnly` `true` (its own normal `idempotencyKey`; a quote spends nothing and leaves the key unused). Read `quote.requiredCredits` and `quote.remainingCredits`.
2. Add them up, including the retries the plan allows, and show the person one total for the run, with the credits left when known. Ask once.
3. Send each command without `quoteOnly` and with `maxCredits` equal to its `requiredCredits`.

If a real call is refused with `cost_confirmation_required` or `credits_exhausted`, show its `requiredCredits` and `remainingCredits` and ask again before any further paid call. The completed job's `admittedCredits` is the actual charge; keep it in the job ledger.

## Polling and downloads

`alpine_start_media_job` returns a queued `imageGenerationId` or `videoGenerationId` and its `admittedCredits`, never a result. Poll `alpine_get_media_job` (`job.kind` and `job.generationId`) until `status` is `completed` or failed; pending or generating is not completed. Never resubmit a job whose provider outcome is unknown. From the completed job keep `outputs[].assetId`, `assets[].previewUrl` (the file URL) and `admittedCredits`, and download that URL with `curl -fL`.

For the picture-story binder, write each completed frame into `results.json` as `{"output_slot": "...", "id": "<output assetId>", "status": "completed", "result_url": "<file url>", "params": {"medias": [{"data": {"id": "<referenced assetId>"}}]}}`, with one `medias` entry per `referenceAssetIds` value actually sent. The output `assetId` is the job identity here, because Alpine references outputs by `assetId`.

## Narration

`hyperframes tts --list --json` lists the voices. Generate a take with `hyperframes tts --text-file block01.txt --voice <voice id> --output voice01.wav` (add `--lang` for a language the voice prefix does not imply). The default voice is the first one listed for the request's language (`af_heart` for American English). Keep one voice ID for the whole video. Kokoro speaks every character it is given: send only the spoken line, never a delivery cue or time window. Never change `--speed` to make a take fit; rewrite the text. If `tts` reports that `kokoro-onnx` is not installed, it is a missing dependency: say so, and with the person's agreement install `kokoro-onnx` and `soundfile` into a project virtual environment and point `HYPERFRAMES_PYTHON` at its python.

## Styles

Use `references/styles.md` and these public style names as the catalog: Editorial Motion Graphics, Stickman cartoon, Watercolor Chronicle, Fairy Tale & Myth, Paper Diorama, Pastel Flat 2D, Colorful 3D, Hand Drawn, Poster Vector, Mannequin. Write the chosen style into one stable style description and generate a style key image from it.

## Delivery

Send the final MP4 into the person's workspace as [alpine-delivery.md](../../hyperframes/references/alpine-delivery.md) says (upload, import, attach to a named post), and report its `assetId` and Library link from `alpine_list_assets`.
