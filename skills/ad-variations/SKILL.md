---
name: ad-variations
description: Make new versions of a video ad that is running on Meta, the workspace's own or a tracked competitor's - another hook, another opening, another person, outfit, setting, product or on-screen text - keeping the rest of the ad. Use for "which video ads are we running", "make variations of this ad", "three new hooks for that ad", "remake this competitor ad for us".
---

# Ad variations

Turn one running video ad into new versions to upload and test. A variation keeps what the ad already proved (its motion, framing, cuts, timing, format, sound and any text you are not changing) and changes only what the person agrees to. Start with hooks: the first seconds decide whether anyone watches the rest.

Everything runs on the person's Alpine Reach workspace through the Alpine Reach tools. Never invent an ad, a video or a result.

## 1. Find the ads

1. Resolve the workspace with `alpine_list_projects` (ask once only if more than one is approved).
2. Call `alpine_ads` for that workspace. The workspace's own pages come first (`isOwn`), then the advertisers it tracks.
3. Show only the ads that are running with a video (`hasVideo`), newest-proven first: advertiser, how many days it has run, the opening line, and the Ad Library link. Say plainly that Alpine reads Meta's public Ad Library: it knows the ads, their videos, dates and texts, not campaign names, ad sets, spend or results.
4. If the person names a competitor the workspace does not track, say it must be added on the Ads page of the workspace first.

## 2. Bring the chosen ad's video in

Call `alpine_import_asset` with the projectId, the ad's `adArchiveId` and an idempotency key made from the project and the ad. It returns the video's assetId in the workspace Library.

- `ad_has_no_video`: this ad is an image or carousel; offer the video ads instead.
- `ad_video_link_expired`: Meta's link to that video has expired; the ad must be read again (Ads page, refresh) before its video can be used. Stop there.
- If the tool does not accept `adArchiveId` yet, say the ad's video cannot be brought into Alpine yet and stop. Never make a "variation" from the ad's text alone and present it as a variation of the video.

## 3. Agree on the variations

Watch the ad first: describe in two or three lines what happens in it (opening, the person or product, setting, on-screen text, the call to action), from the ad's body, opening line and the video itself.

Propose three variations, hooks first, each one change (or one tight group of changes) on top of the same ad:

1. **Hook**: a different opening line or on-screen opening text, or a different first shot, built to stop the scroll for the same audience.
2. **Hook**: a second, clearly different hook angle (a question, a bold claim, a result shown first, a pain named).
3. **One more change** the ad invites: another person or outfit, another setting or background, another product shot, another on-screen text, or another language.

Write each as one short line the person can edit. Let them change, swap or drop any of them, and add their own. Keep what they say exactly. Do not ask for length, format, model or how many; three is the default, and the format and length stay the ad's own unless they ask.

If the person attaches an image (their product, a person, an outfit), use it as a reference for the variation that needs it.

## 4. Price, once

For each agreed variation, ask Alpine for its price: call `alpine_start_media_job` with `maxCredits` 1 and an idempotency key starting with `quote-`; the refusal reports `requiredCredits` (and `remainingCredits`). Add them up and show one number for the whole set, with the credits left when known. Ask once. Nothing is spent until they say yes.

## 5. Generate

For each variation, `alpine_start_media_job` with kind `video`, the imported video's assetId as the source video, any reference image assetIds, its own idempotency key and `maxCredits` equal to its `requiredCredits`. Write the prompt as an edit of the source:

`Edit [Video 1]. Keep its motion, framing, cuts, timing, format, sound and all text not named here. Change: <the agreed change, concrete: the new opening line word for word, the new person, outfit or setting>.`

Poll `alpine_get_media_job` until each one is done or failed; never retry a failed one silently. When done, give each variation's Library link. Offer to attach a variation to a planned post (`alpine_attach_asset`) when the person has one.

## Notes

- Variations land in the workspace Library like every generation.
- The recipe follows the public description of Higgsfield's Ad Multiplier skill (higgsfield.ai/skills/ad-multiplier): independent variations of one 4 to 30 second ad that keep its motion, framing, cuts, timing, aspect ratio, audio and untargeted text.
