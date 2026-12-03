# Send the finished video to Alpine Reach

Added by Alpine Reach. A video rendered with HyperFrames lives on this machine until it is sent. When the Alpine Reach tools are connected, finish every delivery render with these steps, in the workspace the person is working in (ask once if more than one is approved: `alpine_list_projects`).

1. Read the rendered file's size in bytes and its sha256 (`shasum -a 256 <file>`). MP4 only, up to 100 MB.
2. `alpine_create_upload` with the projectId, `video/mp4`, the size and the sha256.
3. POST the bytes to the returned `uploadUrl` with exactly the returned Content-Type (the `curl` field is ready; replace FILE with the path). Read `storageId` from the reply.
4. Within 30 minutes, `alpine_import_asset` with the projectId, the file name, `video/mp4`, the `storageId`, the size, `expectedSha256` and an idempotency key made from the project and file hash. It returns the `assetId`.
5. When the video is for a planned post (a Reel, Short or long-form post the person named, or one you created as a draft for it), `alpine_attach_asset` with `target.kind` `post`, the `postId` and its current `expectedVersion` (read it with `alpine_list_posts`).
6. Tell the person it is in the workspace Library, with the `canonicalUrl` from `alpine_list_assets`.

If a tool reports missing access, give the person the approval link it returns and continue after they approve. Never send the video to another workspace.
