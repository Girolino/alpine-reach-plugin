---
version: 0.14.0
name: marketing-video
description: |
  Make a branded ad video in the person's Alpine Reach workspace:
  UGC, tutorial, unboxing, product showcase, product review, TV
  spot, wild card and virtual try-on, with a presenter, a product,
  an opening hook and a setting.
  Use when: "create an ad", "make a UGC video", "unboxing",
  "presenter video", "product video", "TV spot", "try-on video",
  "make an ad from this product link".
  NOT for: a single still image, faceless or narrated explainers
  (use faceless-video), brand systems, thumbnails, photoshoots,
  or video scoring.
argument-hint: "[what to make] [attached photos] [length] [format]"
allowed-tools: Bash
---

# Marketing video

Branded ad video: a presenter + a product + an optional opening hook and setting + an ad-style mode. Every generation, poll, upload and delivery runs on the Alpine Reach tools in `references/alpine-tools.md`; Alpine picks the model.

If `alpine_start_media_job` is not among your Alpine Reach tools, video generation is not available on this connection: say plainly "Video generation needs the normal Alpine Reach connection (https://app.alpinereach.io/api/mcp); this one does not include it." and stop before any paid step.

If any Alpine Reach tool answers that the connection needs approval (`approval_required` or `capability_approval_required`), do not keep calling tools: each refused call opens its own request. Call `alpine_request_access` once with requestedCapabilities ["projects:read","accounts:read","analytics:read","content:read","content:write","memory:write","strategy:write","workflows:run","posts:read","posts:write","media:read","media:generate"] and the workspace's projectId (the set every Alpine Reach skill uses, so one approval covers the whole job), give the person the one approval link it returns, and continue after they approve.

## Step 0: Connection

Before any other call, `alpine_get_connection` with `{ "pluginVersion": "1.2.0" }`; if `plugin.status` is `outdated`, tell the person once how to update, as the alpine-reach-setup skill says. The workspace must list `media:generate`; if it does not, `alpine_request_access` and give the person the approval link. If more than one workspace is approved, ask once which one (`alpine_list_projects`).

## UX Rules

1. Be concise. No raw IDs, no JSON dumps in chat. Return the Library link for the generated video.
2. No internal jargon. Don't narrate "probing the price", "polling job".
3. Detect the user's language from the first message and reply in it. The presenter speaks that language unless the person asks for another. Technical args (`aspectRatio` `9:16`) stay English.
4. Don't batch-ask. Ask one thing at a time only if genuinely missing.
5. Price before spending: one number for the whole run, asked once (`references/alpine-tools.md`, Cost).
6. Start a job with `alpine_start_media_job`, then poll `alpine_get_media_job` until it is terminal.
7. Prompt-only or explanation-only requests return text without submitting a job.
8. Never choose or name a model. If the person asks for a specific model, tell them models are chosen in Alpine's Media Studio.

## Inputs

What the person says: what to make, optional attachments (a photo of the presenter, the product, the garment), optionally a length and a format. Never ask for length, format, resolution, model or count unless the person raised it. Defaults: vertical `9:16`, 15 seconds, one video.

## Concepts

- **Avatar**: presenter face. A photo the person attached, imported as an asset (`references/marketing-avatars.md`). For UGC modes, an avatar is optional if the brief clearly mentions a person; generate a presenter still from the brief. Use an attached photo when the person wants a specific presenter.
- **Product**: brand item with title + reference images. From photos the person attached, a product URL, or the workspace's own product (`references/marketing-products.md`).
- **Webproduct**: App Store / web page version. A screenshot or page image stands in for the product photo.
- **Hook**: opening angle / ad hook. You write it as the presenter's first spoken line. Hook text is prepended to the video prompt; it does not replace the rest of the prompt (`references/marketing-setup-items.md`).
- **Setting**: environment / scene context, one sentence in the opening still and the video prompt.
- **Ad reference**: an inspiration video to model the ad after. Not available on Alpine (`references/marketing-ad-references.md`).

### UX rules (additional)

- One question per phase. Don't ask product+avatar+mode upfront.
- **Two ad approaches are mutually exclusive.** Either the user gives an ad reference video (reference-driven) **or** the ad is composed from blocks (hook/setting), never both. Reference-driven is not available on Alpine: say so in one line and compose from blocks, describing the reference's hook and setting in words if the person described them.

### Workflow: quick ad video

1. **Get product.**
   - Attached photos → upload and import each one (`references/alpine-tools.md`); keep the `assetId`s.
   - URL → read the page for title, description and a product image; import the image by its HTTPS URL with `alpine_import_asset`.
   - The workspace's own product (the person says "my", "our", or names the workspace brand) → title and description from `alpine_get_brand_context`.
   - Nothing named and nothing attached, in a mode that shows a product → ask what the product is (one question).
   Keep the title and a one-line description.
2. **Pick avatar if needed.**
   - Attached presenter photo → import it; keep the `assetId`.
   - Otherwise, for UGC modes, describe a presenter who fits the brand voice and the audience; the opening still in step 5 creates them.
3. **Write setup items.**
   - Hook: one opening line, spoken in the first 2 seconds.
   - Setting: one scene sentence.
   Only for `ugc`, `ugc_how_to`, `ugc_unboxing`, `product_review`, `ugc_virtual_try_on`.
4. **Pick mode.** Default is `ugc`. Other current slugs: `ugc_how_to`, `ugc_unboxing`, `product_showcase`, `product_review`, `tv_spot`, `wild_card`, `ugc_virtual_try_on`, `virtual_try_on`. Pick from the request with the picking flow in `references/marketing-modes.md`; do not ask. **Hook/setting are valid only for `ugc`, `ugc_how_to`, `ugc_unboxing`, `product_review`, `ugc_virtual_try_on`**. Do not write a hook or setting block for the other modes.
5. **Price the run.** Two planned calls: the opening still and the video. Quote them and show one total (`references/alpine-tools.md`, Cost). Ask once.
6. **Generate.**
   a. Opening still: `alpine_start_media_job` with `kind` `image`, the still prompt from `references/marketing-modes.md`, `aspectRatio` `9:16` (or the format the person asked for), and `referenceAssetIds` = the attached presenter, product or garment `assetId`s. Poll until completed; keep the output `assetId`.
   b. Video: `alpine_start_media_job` with `kind` `video`, `startFrameAssetId` = the still's `assetId` (a start frame animates the still), the video prompt, `aspectRatio` `9:16`, `durationSeconds` `15`. No `referenceAssetIds` beside a start frame: the still already carries the presenter, product and setting. Poll until completed.
7. **Deliver.** Library link from `alpine_list_assets` + one-line summary (mode, duration). If the person named a planned post, attach the video with `alpine_attach_asset` (`references/alpine-tools.md`, Delivery).

### Click-to-Ad shortcut (URL-driven)

When the user gives a product URL and wants a marketing video in one go: read the page, import its main product image by URL, and run the quick ad video workflow from step 2 with mode `ugc`, 15 seconds, `9:16`. Repeated runs for the same URL reuse the imported image instead of importing it again (`alpine_list_assets`).

## Errors

- No request for what to make → ask for it.
- An `aspectRatio` or `durationSeconds` the task cannot do is adjusted → report the value `alpine_get_media_job` says was used.
- A missing access refusal → give the person the approval link it returns and continue after they approve.
- A failed job → surface the reason in one line; often prompt content or safety. Rephrase once with the person's agreement; never resubmit a job whose outcome is unknown.

See `references/troubleshooting.md` for more.

## Reference docs

Load on demand:

- `references/alpine-tools.md`: Alpine Reach calls, requests, cost, polling and delivery
- `references/prompt-engineering.md`: writing prompts that work
- `references/troubleshooting.md`: common errors and fixes
- `references/marketing-avatars.md`: attached vs generated presenters
- `references/marketing-products.md`: URL vs attached product
- `references/marketing-setup-items.md`: hooks and settings
- `references/marketing-ad-references.md`: ad reference videos (not available)
- `references/marketing-modes.md`: every mode and the prompt structure
