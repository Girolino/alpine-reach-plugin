# Alpine Reach tools for this skill

Added by Alpine Reach. This skill was written for the Higgsfield CLI and its Marketing Studio. In this plugin every generation, poll, upload and delivery runs on the Alpine Reach tools instead, in the workspace the person is working in (ask once if more than one is approved: `alpine_list_projects`). Generated images and videos land in that workspace's Library on their own.

You ask Alpine for an image or a video; Alpine picks the model. Each task has one model, set by an admin in Alpine's Media Studio. Never choose or name a model. If the person asks for a specific model, tell them models are chosen in Alpine's Media Studio.

## Mapping

| Higgsfield call in the original | Alpine Reach equivalent |
| --- | --- |
| `higgsfield account status` | `alpine_get_connection`: the workspace must list `media:generate`. If it does not, `alpine_request_access` and give the person the approval link. |
| `higgsfield model get marketing_studio_video` | Nothing to inspect. Send the request fields below; read the resolved aspect, resolution and duration from `alpine_get_media_job`. |
| `higgsfield generate cost` | The price probe in Cost, below. |
| `higgsfield generate create marketing_studio_video ... --wait` | An opening still (`kind` `image`), then the video (`kind` `video`, `inputMode` `frame`), each polled with `alpine_get_media_job`. |
| `--mode <slug>` | Written into both prompts (`marketing-modes.md`, Prompt structure). |
| `--avatars` (preset) | A presenter described in the opening still prompt. |
| `--avatars` (custom), `avatars create` | The attached photo, uploaded and imported; its `assetId` in the still's `referenceAssetIds`. |
| `--product_ids`, `products create` | The attached product photos, uploaded and imported; their `assetId`s in the still's `referenceAssetIds`. |
| `products fetch --url`, `webproducts fetch`, `--url` (Click-to-Ad) | Read the page; `alpine_import_asset` with the product image's HTTPS `url`. |
| `products list`, `avatars list` | `alpine_list_assets` with `type` `image`; the workspace's own product from `alpine_get_brand_context`. |
| `hooks list`, `--hook_id` | A hook line you write (`marketing-setup-items.md`). |
| `settings list`, `--setting_id` | A setting sentence you write. |
| `ad-references create`, `--ad_reference` | Not available (`marketing-ad-references.md`). |
| `--start-image`, `--image` (media roles) | `startFrameAssetId` (video), `referenceAssetIds` (image). |
| `--end-image` | `endFrameAssetId`, only when the person supplies a last frame. |
| `--generate-audio true` | `generateAudio` `true`. |
| `higgsfield upload create <photo>` | Uploads, below. |
| Returning the result URL | Delivery, below. |

## Requests

The opening still: `kind` `image`, `prompt`, `aspectRatio` (same as the video), `resolution` `2K`, optional `referenceAssetIds` (up to 6: presenter, product, garment), `outputCount` 1.

The video: `kind` `video`, `prompt`, `inputMode` `frame`, `startFrameAssetId`, `aspectRatio` (`9:16` default), `durationSeconds` (15 default; offered 3, 4, 5, 6, 8, 10, 12, 15), `resolution` `720p`, `generateAudio` `true`, `outputCount` 1. Do not send `referenceAssetIds` together with `startFrameAssetId`. If a duration, aspect or resolution is refused, use the nearest value the refusal names.

<!-- TEMPORARY BLOCK: START -->
> **Temporary until the 03/12 release:** the current tool still needs a model; pass `modelId` `heygen/heygen-video-1` for video and `modelIds` `["gpt-image-2.5-sunburst"]` for images. Delete this block when the release is live.
>
> Price rules for the "about N credits" fallback in Cost, for those two models: an image costs 1 credit at 1K or 2K (6 at 4K). A video costs ceil(seconds × rate × 21) credits, with rate in USD per second: 0.018 at 720p/768p from text or a start frame, 0.05 with reference images; 0.05 and 0.09 at 1080p. A 15 second video from a start frame is 6 credits; with reference images it is 16. Video lengths are 5 to 15 seconds.
<!-- TEMPORARY BLOCK: END -->

## Uploads

For each attached photo (PNG, JPEG or WebP, up to 8 MB):

1. Read its size in bytes and its sha256 (`shasum -a 256 <file>`).
2. `alpine_create_upload` with the projectId, the MIME type, the size and the sha256.
3. POST the bytes to the returned `uploadUrl` with exactly the returned Content-Type (the `curl` field is ready; replace FILE). Read `storageId` from the reply.
4. Within 30 minutes, `alpine_import_asset` with the projectId, the file name, the MIME type, the `storageId`, the size, `expectedSha256` and an idempotency key made from the project and the file hash. It returns the `assetId`.

## Cost

Price the whole run before any paid call, as one number:

1. For each planned call (the opening still and the video), send the same `alpine_start_media_job` request with `maxCredits` 1 and its own `idempotencyKey` starting with `quote-`. The video probe needs a `startFrameAssetId`, which exists only after the still: probe it with any image already in the Library (`alpine_list_assets`). Do not probe the still: one image at 1K or 2K costs 1 credit, so a `maxCredits` 1 probe would run it; count it as 1 credit.
2. When the refusals report `requiredCredits`, add them up and show the person one total for the run. Ask once.
3. If a refusal carries no numbers, compute from the price rules and say "about N credits". Ask once.
4. Run each call with its real `idempotencyKey` (never a `quote-` key) and `maxCredits` equal to its `requiredCredits` (or the computed number).

If a real call is refused with `cost_confirmation_required` or exhausted credits and the refusal carries `requiredCredits` or `remainingCredits`, show those numbers and ask again before any further paid call. The completed job's `admittedCredits` is the actual charge.

## Polling

`alpine_start_media_job` returns a queued `imageGenerationId` or `videoGenerationId` and its `admittedCredits`, never a result. Poll `alpine_get_media_job` (`job.kind` and `job.generationId`) until `status` is `completed` or failed; pending or generating is not completed. Never resubmit a job whose provider outcome is unknown. If `operationState` is `awaiting_user`, read `alpine_get_operation` with the `operationId`; when its `nextAction` is `renew_authorization`, call `alpine_renew_operation_authorization` and keep polling (it costs nothing and does not start a new job). From the completed job keep `outputs[].assetId` and `admittedCredits`.

## Delivery

The video is already in the workspace Library. Give the person its Library link (`canonicalUrl` from `alpine_list_assets` with `type` `video`) and a one-line summary (mode, duration). When the video is for a planned post the person named, `alpine_attach_asset` with `target.kind` `post`, the `postId` and its current `expectedVersion` (read it with `alpine_list_posts`). Never send the video to another workspace.
