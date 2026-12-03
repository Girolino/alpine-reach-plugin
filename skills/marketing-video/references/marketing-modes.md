# Marketing Studio Modes

Current modes. Alpine has no mode parameter: the mode is written into the opening still prompt and the video prompt (Prompt structure, below).

| Mode slug | Human-readable label | Hook/setting | Best for |
|---|---|---|---|
| `ugc` | UGC | ✅ | Default. Casual, organic-feel content from a presenter. |
| `ugc_how_to` | Tutorial | ✅ | "Here's how to use this." Tutorial / explainer. |
| `ugc_unboxing` | Unboxing | ✅ | "Just got this in the mail." Unboxing reveal. |
| `product_showcase` | Product Showcase | ❌ | Clean product highlight, polished. |
| `product_review` | Product Review | ✅ | Presenter giving an opinion on the product. |
| `tv_spot` | TV Spot | ❌ | Broadcast-style commercial. Higher production. |
| `wild_card` | Wild Card | ❌ | Experimental, model picks the vibe. |
| `ugc_virtual_try_on` | UGC Virtual Try On | ✅ | Person trying on clothing/accessories, UGC vibe. |
| `virtual_try_on` | Pro Virtual Try On | ❌ | Same but more polished, model-driven. |

The "Hook/setting" column shows whether a hook line and a setting sentence belong in the prompt for that mode. Modes marked ❌ leave them out.

**Default when the user doesn't specify:** `ugc`.

## Picking flow

- "Looks like a real person filmed on phone" → `ugc` family (`ugc`, `ugc_unboxing`, `ugc_virtual_try_on`, `ugc_how_to`)
- "Polished broadcast commercial" → `tv_spot`
- "Show the product itself, less presenter" → `product_showcase`
- "Presenter giving an opinion" → `product_review`
- "Try clothing on someone" → `virtual_try_on` (polished) or `ugc_virtual_try_on` (organic feel)
- "Surprise me / something different" → `wild_card`

## Prompt structure

Two prompts per video: the opening still (the first frame) and the video (what happens from that frame). Write the still prompt first; the video prompt describes motion and speech, not the frame again (`prompt-engineering.md`).

**Opening still:** `<mode look>. <presenter>, <what they hold or wear: the product>. <setting>. Vertical first frame of a <mode label> ad.` With attached images, refer to them by role ("the woman in the first reference image", "the product in the second") and describe only the change.

**Video:** `<mode label> ad, <mode look>. Hook (0-2 s): she says "<hook line>". <2 to 3 beats with seconds and the exact spoken lines>. <closing line or call to action>. <camera>.` About 2.5 spoken words per second: 35 to 40 words for 15 seconds. Spoken lines in quotes, in the person's language.

| Mode slug | Mode look |
|---|---|
| `ugc` | Handheld phone selfie video, natural light, casual talk to camera |
| `ugc_how_to` | Handheld phone video, presenter shows the steps on the product as she explains |
| `ugc_unboxing` | Handheld phone video, presenter opens the package and reacts to the reveal |
| `product_showcase` | Polished studio product film, the product is the subject, slow camera moves, no talking presenter |
| `product_review` | Presenter seated facing camera, gives an honest opinion while holding the product |
| `tv_spot` | Broadcast commercial, cinematic lighting, two or three cuts, voice-over and end line |
| `wild_card` | An unexpected concept you choose for the product, stated in one sentence |
| `ugc_virtual_try_on` | Handheld mirror or selfie video, presenter tries on the garment and turns to show it |
| `virtual_try_on` | Polished fashion film, model wears the garment, controlled light, slow turn |

## Other parameters

For the video request (`alpine-tools.md`, Requests):

- `aspectRatio`: `9:16` by default; `16:9`, `1:1`, `4:3`, `3:4` when the person asks. The opening still uses the same aspect, because a start frame sets the video's shape.
- `durationSeconds`: 15 by default; the person's length when they give one, rounded to the nearest offered value (5, 6, 8, 10, 12, 15). Longer ads are several clips.
- `resolution`: `720p` by default.
- `generateAudio`: `true`. The presenter speaks.
- Presenter: an attached photo, or one created in the opening still. See `marketing-avatars.md`.
- Product: attached photos or a product URL. See `marketing-products.md`.
- Hook and setting: written lines. See `marketing-setup-items.md`.
