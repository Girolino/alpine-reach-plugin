# Avatars

## Attached vs Generated

| | Generated | Attached |
|---|---|---|
| Source | Created in the opening still from the brief | User-uploaded photo |
| Cost | Part of the opening still | Cost of upload (none) |
| Diversity | Unlimited, described in words | The person in the photo |
| Use when | Generic ad, fast turnaround | Brand-specific face, founder, employee |

## Generating a presenter

Describe the presenter in the opening still prompt: age range, look, clothing and expression that fit the brand voice and the audience. Example: "a woman in her late twenties, casual sweater, warm expression, looking into the phone camera".

## Using an attached photo

Upload and import the photo (`alpine-tools.md`, Uploads); keep the returned `assetId`. Pass it in `referenceAssetIds` of the opening still and describe the change, not the person: "the woman in the reference image holds the product in her kitchen".

## Passing to video

The opening still carries the presenter into the video as its `startFrameAssetId`. The video prompt names them by role ("she") and describes what they do and say.

For UGC modes, an attached avatar is optional if the brief clearly mentions a person and no specific presenter was requested; generate one in the opening still.
