---
name: ad-variations
description: Make new versions of a video ad that is running on Meta, the workspace's own or a tracked competitor's - another hook, another opening, another person, outfit, setting, product or on-screen text - keeping the rest of the ad. Use for "which video ads are we running", "make variations of this ad", "three new hooks for that ad", "remake this competitor ad for us".
---

# Ad variations

Turn one running video ad into new versions to upload and test. A variation keeps what the ad already proved (its motion, framing, cuts, timing, format, sound and any text you are not changing) and changes only what the person agrees to. Start with hooks: the first seconds decide whether anyone watches the rest.

If `alpine_start_media_job` is not among your Alpine Reach tools, video generation is not available on this connection: say plainly "Video generation needs the normal Alpine Reach connection (https://app.alpinereach.io/api/mcp); this one does not include it." and stop before any paid step.

If any Alpine Reach tool answers that the connection needs approval (`approval_required` or `capability_approval_required`), do not keep calling tools: each refused call opens its own request. Call `alpine_request_access` once with requestedCapabilities ["projects:read","accounts:read","analytics:read","content:read","content:write","memory:write","strategy:write","workflows:run","posts:read","posts:write","media:read","media:generate"] and the workspace's projectId (the set every Alpine Reach skill uses, so one approval covers the whole job), give the person the one approval link it returns, and continue after they approve.

Everything runs on the person's Alpine Reach workspace through the Alpine Reach tools. Never invent an ad, a video or a result.

## 1. Find the ads

1. Call `alpine_get_connection` with `{ "pluginVersion": "1.2.0" }`; if `plugin.status` is `outdated`, tell the person once how to update, as the alpine-reach-setup skill says. Then resolve the workspace with `alpine_list_projects` (ask once only if more than one is approved).
2. Call `alpine_ads` for that workspace. The workspace's own pages come first (`isOwn`), then the advertisers it tracks.
3. Show only the ads that are running with a video (`hasVideo` true marks a video ad; `videoLinkFresh` true means its video can be brought in now), newest-proven first: advertiser, how many days it has run, the opening line, and the Ad Library link. Say plainly that Alpine reads Meta's public Ad Library: it knows the ads, their videos, dates and texts, not campaign names, ad sets, spend or results.
4. If the person names a competitor the workspace does not track, say it must be added on the Ads page of the workspace first.

## 2. Bring the chosen ad's video in

Call `alpine_import_asset` with the projectId, the ad's `adArchiveId` and an idempotency key made from the project and the ad. It returns the video's assetId in the workspace Library.

- `ad_has_no_video`: this ad is an image or carousel; offer the video ads instead.
- `ad_not_running`: the ad has stopped running; ask the person to pick a running ad.
- `ad_video_link_expired`: Meta's link to that video has expired. Wait for Alpine's next collection of that advertiser's ads, or use a current video file of the ad the person has. Stop there until one of those is available.

Never make a "variation" from the ad's text alone and present it as a variation of the video: without the imported video, stop.

## 3. Agree on the variations

Watch the ad first: describe in two or three lines what happens in it (opening, the person or product, setting, on-screen text, the call to action), from the ad's body, opening line and the video itself.

Propose three variations, hooks first, each one change (or one tight group of changes) on top of the same ad:

1. **Hook**: a different opening line or on-screen opening text, or a different first shot, built to stop the scroll for the same audience.
2. **Hook**: a second, clearly different hook angle (a question, a bold claim, a result shown first, a pain named).
3. **One more change** the ad invites: another person or outfit, another setting or background, another product shot, another on-screen text, or another language.

Write each as one short line the person can edit. Let them change, swap or drop any of them, and add their own. Keep what they say exactly. Do not ask for length, format, model or how many; three is the default, and the format and length stay the ad's own unless they ask.

If the person attaches an image (their product, a person, an outfit), use it as a reference for the variation that needs it.

## 4. Price, once

For each agreed variation, ask Alpine for its price: send the same `alpine_start_media_job` command you will run in step 5, with `quoteOnly` `true` (its own normal idempotency key; a quote spends nothing and leaves the key unused). Read `quote.requiredCredits` and `quote.remainingCredits`. Add them up and show one number for the whole set, with the credits left when known. Ask once. Nothing is spent until they say yes.

## 5. Generate

If the price quote or a generation answers that video editing is not verified or not configured, say plainly that Alpine's video edit is switched off right now and stop; do not fall back to a new video made from text and call it a variation.

For each variation, `alpine_start_media_job` with kind `video`, `sourceVideoAssetId` = the imported video's assetId, optional `referenceAssetIds` for a new product or person image the person attached, `durationSeconds` only if the person asked for a length (edits take 4 to 30 seconds), its own idempotency key, no `quoteOnly`, and `maxCredits` equal to its `requiredCredits`. Send no other field: a model, resolution or audio field is refused. Write the prompt as an edit of the source:

`Edit [Video 1]. Keep its motion, framing, cuts, timing, format, sound and all text not named here. Change: <the agreed change, concrete: the new opening line word for word, the new person, outfit or setting>.`

If a call is refused with `cost_confirmation_required` or `credits_exhausted`, show its `requiredCredits` and `remainingCredits` and ask again before any further paid call. Poll `alpine_get_media_job` until each one is done or failed; never retry a failed one silently. When done, give each variation's Library link. Offer to attach a variation to a planned post (`alpine_attach_asset`) when the person has one.

## Notes

- Variations land in the workspace Library like every generation.
- The recipe follows the public description of Higgsfield's Ad Multiplier skill (higgsfield.ai/skills/ad-multiplier): independent variations of one 4 to 30 second ad that keep its motion, framing, cuts, timing, aspect ratio, audio and untargeted text.
