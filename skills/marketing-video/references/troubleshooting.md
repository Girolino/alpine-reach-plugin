# Troubleshooting

## Access

- The workspace does not list `media:generate` → `alpine_request_access`, give the person the approval link, continue after they approve.
- More than one workspace approved → ask once which one (`alpine_list_projects`).

## Validation

- No request for what to make. Ask.
- A refused `aspectRatio`, `durationSeconds` or `resolution` → use the nearest value the refusal names.
- `referenceAssetIds` beside `startFrameAssetId` refused → drop the references; the opening still already carries them.

## Job lifecycle

- `failed`: server-side failure. Often prompt content / safety. Try rephrasing.
- Pending or generating for a long time: keep polling `alpine_get_media_job`. Never resubmit a job whose provider outcome is unknown.

## Cost

- `cost_confirmation_required` or exhausted credits with `requiredCredits` or `remainingCredits` → show those numbers and ask again before any further paid call.
- The quote is in `alpine-tools.md`, Cost. Useful when the user asks "how much will this cost?".
