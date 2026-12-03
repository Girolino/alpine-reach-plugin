# Troubleshooting

## Access

- The workspace does not list `media:generate` → `alpine_request_access`, give the person the approval link, continue after they approve.
- More than one workspace approved → ask once which one (`alpine_list_projects`).

## Validation

- No request for what to make. Ask.
- An `aspectRatio` or `durationSeconds` the task cannot do is adjusted → report the value `alpine_get_media_job` says was used.
- `invalid_input` for a model, resolution, input mode, output count or audio field → drop that field; the request accepts only the fields in `alpine-tools.md`, Requests.
- `referenceAssetIds` beside `startFrameAssetId` refused → drop the references; the opening still already carries them.

## Job lifecycle

- `failed`: server-side failure. Often prompt content / safety. Try rephrasing.
- Pending or generating for a long time: keep polling `alpine_get_media_job`. Never resubmit a job whose provider outcome is unknown.

## Cost

- `cost_confirmation_required` or `credits_exhausted` with `requiredCredits` and `remainingCredits` → show those numbers and ask again before any further paid call.
- The quote (`quoteOnly` `true`) is in `alpine-tools.md`, Cost. Useful when the user asks "how much will this cost?".
