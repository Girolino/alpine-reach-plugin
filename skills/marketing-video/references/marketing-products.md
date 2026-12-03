# Products

Three ways to get a product: URL (title, description, image from the page), attached photos, or the workspace's own product.

## URL (default when a link is given)

Read the page for the title, a one-line description and the main product image URL. Import the image:

`alpine_import_asset` with the projectId, a file name, the image MIME type, an idempotency key made from the project and the URL, and `url` = the image URL. It returns the `assetId`.

If the import fails, check the reason: usually an invalid URL, a blocked page or an image over 8 MB. Ask for a product photo.

App Store and web pages (an app or a software product): use a screenshot or the page's main image as the product image. If none is reachable, show the product on a phone or laptop screen in the opening still, described in words.

## Attached photos

When the user has product photos and details: upload and import each photo (`alpine-tools.md`, Uploads), keep the `assetId`s, and take the title and description from what the person said.

## The workspace's own product

When the person means the workspace's own product, read `alpine_get_brand_context` for the product name, what it does and the call to action. Use only claims that context supports.

## Listing

`alpine_list_assets` with `type` `image` lists images already in the workspace Library, for a product imported before.
