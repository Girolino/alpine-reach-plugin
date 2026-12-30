---
name: analyze-a-post
description: Find the video attached to an Alpine Reach calendar post, match raw clips to published Reels, recreate an edit or animation, report monthly results, compare weekly audience growth by network, report combined Instagram and YouTube audience growth, or analyze an Instagram, TikTok, YouTube or LinkedIn post or profile link. Use for video retrieval, edit comparisons, follower and subscriber growth since a date, transcripts, hooks, performance against the account's normal and what to borrow.
---

# Analyze a post or profile link

## Get a calendar video

For an Alpine post link, use the exact approved workspace and post in the link. Stop if the workspace is missing. Never substitute another workspace with a similar name.

1. Call `alpine_get_review_state` with the post target. For unpublished posts request `includeDetails` as boolean true when available. Read `details.media` or the attachment list in the additional text block. Keep their order and thread positions.
2. For a video, call `alpine_list_assets` in that workspace with type `video` and limit 50. When available, pass `includeDetails` as boolean true. A transcript excerpt gives spoken words. Related post text supplies context only. Match the attachment's exact asset ID. Follow `nextCursor` until matched or done. A title, filename or calendar thumbnail cannot establish a match.
3. Use the matched video's `previewUrl` for the file and `canonicalUrl` for the Library link. Keep the file address private. If a download was requested, confirm it actually saved and opens as video before claiming delivery. If the attachment list or address is missing, say which part was unavailable. Never replace the attachment with another cut.

## Compare complete weeks or report a calendar month

Resolve relative dates in the workspace timezone. For two complete weeks, use the last two finished weeks, Monday through Sunday unless the person specifies otherwise. State the dates. For last month use the first through last day of the previous calendar month. Call `alpine_get_analytics_summary` for each exact interval and check every connected network separately.

TikTok follower counts may be available only in `alpine_get_owned_insights`. Check there before reporting a gap. A current count cannot establish a historical change. Show the dates actually measured in each account's follower movement. A partial interval is not the requested change. If both weeks lack readings, report both as unavailable, preserve measured zeros, and give no winner. Do not ask for dates the question already defines.

For a monthly report check account coverage and page through `alpine_list_analytics_posts` for that month. Distinguish lifetime interactions on posts published in the month from activity during the month. Flag missing connected posts. Daily reach can count the same person on several days. Never add those readings to claim unique monthly reach or substitute a rolling period. If history is missing, name the missing measures and recommend one concrete way to establish the baseline.

## Report combined audience growth

1. Use the agreed start date. If it is missing, ask for it and stop. Never infer it from a default period or the first stored reading.
2. With an explicit end date, call `alpine_get_analytics_summary` once for the approved workspace, with `from`, `to` and the agreed `timezone` inside `request`. Omit platform and account filters. Use `coverage.combinedGrowth.answer`. Show dates, timezone, start and end readings, and the signed change for each network. Add only the two changes. A net change does not count distinct people.
3. If the end date is open, use `alpine_list_accounts` and `alpine_get_analytics_timeseries` to find the latest local day with readings for both networks, then request the summary through that date. On an older host the list may hide a second profile. Withhold the combined result unless the exact accounts are independently confirmed and both history scans are complete. Use the final dated reading per day. Never add daily totals.
4. Keep measured zeros and losses. For a missing or ambiguous account, incomplete scan, conflicting readings or missing boundary, name the gap and withhold the combined number. Give any verified individual change separately. Never replace a missing reading with another date.

## Match clips, compare edits or recreate an animation

Start with the files. Clip matching and edit comparison need each original clip. Recreating an animation needs the original reference file. If one is absent, ask for it by name and stop that part. A link, thumbnail, transcript or stored analysis cannot replace it. Never say a match, comparison or recreation is complete without the file, or a render is complete until its export exists and has been played.

For an animation, inspect the reference and build it with the available editor. If the person ruled out generated video, do not use a video model. Then follow the export checks below.

Use `alpine_list_accounts` and `alpine_list_analytics_posts` for the approved account and publication period. Request `transcript`, `media` and `provenance` from `alpine_get_published_content` for up to 20 post IDs at a time. Follow returned cursors and reassemble split chunks in order.

For each supplied original, match both a distinctive spoken sequence and a visual detail in the published cut. Cite the published link and the two timecodes for each cue. If either cue is missing or fits several clips, mark the match unresolved. Never infer editing time from a transcript alone.

If asked to reproduce an edit, use the supplied original and the confirmed final cut. Map source in and out points to the final timeline, record crops, captions, overlays and audio changes, then assemble a separate draft with the available editor. Use only supplied or authorized assets. Play the full export alongside the reference, check the opening, each cut, audio sync and final frame, and deliver the playable draft with any differences. Separate measured work time from estimated effort. If a required file or editor is missing, identify it and label the edit plan incomplete. Stop here for matching or retrieval requests.

## Analyze a public link

Goal: tell the person, in a few lines, whether this post beat its own account's normal and by how much, why it likely did, and how to make one like it for their own account. Use the stored data in Alpine Reach; do not open or scrape the link when `alpine_analyze_link` has it.

## 1. Get the evidence

1. Know the project. If no `projectId` is chosen yet, follow the alpine-reach-setup skill.
2. Call `alpine_analyze_link` with `{ "projectId": "...", "url": "<the link as pasted>" }`.
   - `state: "unsupported_link"` with `reason: "short_link"`: ask for the full address the short link opens. Other reasons: say which links work (public Instagram, TikTok, YouTube or LinkedIn post or profile).
   - `state: "not_in_workspace"`: Alpine Reach has no stored posts for that account in this workspace. Tell the person to add the account to the Watchlist in Alpine Reach; its posts arrive with the first read. Stop there; do not guess numbers.
3. For a post, `post` holds its numbers and text. For a profile, `post` is null and `account` plus `bestPosts` carry the answer.

## 2. Read it

- **Did it work?** `timesTypicalInteractions` compares the post with its own account's typical post (median of the last 90 days). 3 times or more is a clear outlier; around 1 is a normal post; under 0.5 underperformed. Use `timesTypicalViews` on video. Add `rankInWindow` ("2nd of 41 posts in 90 days").
- **Too early or unreadable**: `stillGathering` (too new to compare, normally 7 days on TikTok and 3 days elsewhere, with the returned waiting period taking precedence) or `metricsHidden` (likes hidden) means no multiple. Say so and give the raw numbers only.
- **Why**: read `openingLine`, `transcriptOpening` and the caption. Name the mechanism (question, bold claim with a number, pain, story, proof, list, contrarian take, trend audio) and the format (`contentType`). Compare with the account's other `bestPosts`: a pattern shared by several of them is stronger than one post.
- **What it says**: summarize `transcript` in 2 to 4 lines when it exists (`transcriptAvailable`). Quote at most one or two short lines.
- **Account context**: `account.followers`, `typicalViews`, `engagementRatePercent`, `postsPerWeek`. `relation` is `own` for the person's own account.

## 3. Answer

1. **Verdict** in one line: "This post reached 6.2x the account's typical post (1st of 38 in 90 days)."
2. **Why it worked**: 2 or 3 reasons, each tied to something in the post (its opening line, format, topic, length of the caption).
3. **What it says**: the short transcript or caption summary.
4. **Make one like it**: 2 or 3 opening lines and a structure written for the person's own account and offer, modeled on the mechanism, never copied.
5. **Limits**: data age (`lastPostsReadAt` when given), that likes and views are public counts, and that the numbers say nothing about sales.

## Rules

- Every claim carries its number with its base ("6.2x its typical post", "38 posts in 90 days") and the post link.
- Never carry the creator's income claims, results or promises into the person's content. Model the structure, not the claims.
- Answer in the language the person writes in. Write numbers the way that language does (for Brazilian Portuguese: 1.234 e 6,2x).
- Use only data the tool returned. Do not invent numbers, posts or quotes.
- Do not reveal internal ids or fields; use handles, numbers and links.
- This skill reads stored data only and never starts a paid collection.
