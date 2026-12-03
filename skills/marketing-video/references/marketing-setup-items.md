# Marketing Studio Hooks And Settings

Setup items are optional context for the ad video. On Alpine there is no hook or setting library: you write them.

- **Hook** sets the opening angle / ad hook: one line the presenter says in the first 2 seconds. The hook is prepended to the video prompt; it does not replace the rest of the prompt.
- **Setting** sets the scene or environment context: one sentence, used in the opening still and the video prompt.
- **Mode whitelist.** Setup items are valid only for these modes: `ugc`, `ugc_how_to`, `ugc_unboxing`, `product_review`, `ugc_virtual_try_on`. For `product_showcase`, `tv_spot`, `wild_card`, `virtual_try_on`, do not write a hook or setting block. See `marketing-modes.md` for the full table.
- **Mutually exclusive with ad references.** Reference-driven ads are not available on Alpine (`marketing-ad-references.md`).

## Writing items

Hook: a pain, a surprise or a result the audience recognizes, in under 12 words. Examples of angles: "Stop guessing which ads work", "I found out why my competitor's ad never stops running".

Setting: where it is filmed and the light. Examples: "a bright home office with a laptop open", "a kitchen counter in morning light".

When the person supplies a hook or a setting, use their words unchanged.

## Generate With Setup Items

```text
Video prompt: <mode label> ad, <mode look>. Hook (0-2 s): she says "<hook>". <beats>. <closing line>. Setting: <setting>.
```

When using a hook, pass product context whenever possible. Hooks are designed to transition into a product pitch and are weak without the product.

The mode is optional; it defaults to `ugc`. Use another only when the request calls for a specific non-default style.

For UGC modes, an attached presenter is optional if the brief clearly mentions a person; the opening still creates one. Use an attached photo when the user wants a specific presenter.
