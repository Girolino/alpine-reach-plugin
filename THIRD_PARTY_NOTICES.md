# Third-party notices

## HyperFrames skills (HeyGen)

The folders below are copied from https://github.com/heygen-com/hyperframes (`skills/`, commit fe8714d291b134846eeba9fb48b25395e8de1ba1, HyperFrames 0.10.10), Copyright HeyGen, licensed under the Apache License 2.0. The full licence text is in `third_party/hyperframes/LICENSE`.

- `skills/hyperframes`
- `skills/hyperframes-cli`
- `skills/hyperframes-registry`
- `skills/media-use`
- `skills/reverse-any-video`
- `skills/slideshow`
- `skills/style-sampling`

Changes made by Alpine Reach:

- `skills/hyperframes/scripts/plugin-cli.mjs`: reads `skills/hyperframes/hyperframes-release.json` before the host plugin's manifest, so the launcher runs inside the alpine-reach plugin with the HyperFrames release pinned.
- `skills/hyperframes/hyperframes-release.json`: added; pins HyperFrames 0.10.10.
- `skills/hyperframes/references/plugin-installation.md`: one paragraph naming that pin file.
- `skills/hyperframes/SKILL.md`: one delivery line that sends the finished MP4 into the Alpine Reach workspace.
- `skills/hyperframes/references/alpine-delivery.md`: added; the upload, import and attach steps.

Any further change is listed here.
