# Prompt Engineering

## Basics

Image and video models reward concrete, sensory prompts.

- **Subject + setting + style**: "a red fox curled in a snowy pine forest, golden hour, cinematic"
- **Camera**: lens (35mm, 85mm), angle (low, overhead), motion (dolly in, tracking shot)
- **Lighting**: rim light, neon glow, moody backlight
- **Style/medium**: oil painting, watercolor, photograph, anime, 3D render

Keep it under ~200 tokens. Models distort with very long prompts.

## Image-to-image

When passing `referenceAssetIds`, the prompt should describe what changes, not redescribe the input.

Bad: "a man with brown hair in a leather jacket holding coffee, made into anime"
Good: "transform into anime style, vibrant colors, soft cel shading"

## Image-to-video

`startFrameAssetId` anchors the first frame. Prompt describes motion.

- Verbs: zooms in, dollies left, sweeping pan, slow push, fast whip
- Subject motion: "the dancer spins", "smoke rises slowly"
- Don't redescribe the static frame: model already has it.

## Negative phrasing

Phrase positively:
- Instead of "no blur" → "tack sharp"
- Instead of "no people" → "uninhabited landscape"

## Aspect ratio guidance

- `16:9`: landscape, cinematic
- `9:16`: vertical, social
- `1:1`: square, profile / icon
- `4:3`, `3:4`: check the refusal for the nearest offered value

## Safety

Jobs fail on prompts the content policy rejects. Avoid:
- Real public figures
- Sexual content
- Trademarks / branded characters
