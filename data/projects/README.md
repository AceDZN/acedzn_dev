# Portfolio projects

Each published JSON file creates an English and a Hebrew page at
`/{lang}/projects/{slug}`. Existing URLs, including `/projects/dictation`, stay stable.

- `parentId` connects an app to a network or collection using the parent's `id`.
  Leave it absent for a top-level project. References must form a tree with no cycles.
- `kind` is `app`, `network`, or `collection`. Collections can have a null `url`;
  their primary action leads to their apps instead of an external website.
- `order` sets display order, including within a parent.
- `featured` includes a top-level project in the home page's selected work.
- `category` is `education`, `audio`, or `ai`; labels come from the dictionaries.
- `image` points to a local WebP in `public/projects`. Keep both language versions
  of the name, descriptions, and features up to date.

The directory, breadcrumbs, related apps, API, sitemap, and `llm.txt` use this data.
New projects need no new route files.

## Preview sources

Previews were captured from the public project websites on December 4, 2026:

- `workbook.webp`: https://www.workbook.co.il/
- `fuzzbox.webp`: https://fuzzbox.acedzn.dev/
- `tapecut.webp`: https://tapecut.acedzn.dev/
- `goeddy.webp`: https://www.goeddy.com/ (redirects to https://learn.goeddy.com/)

These previews use each app's own Open Graph artwork, converted to WebP:

- `practice-card.webp`: https://practice.workbook.co.il/og/practice-card.jpg
- `typing.webp`: https://typing.workbook.co.il/og/typing-home-card.jpg
- `dictation.webp`: https://dictation.workbook.co.il/og/dictation-card.jpg
- `generators.webp`: https://generators.workbook.co.il/og/generators-card.jpg
- `math-games.webp`: https://math-games.workbook.co.il/og/math-games-card.jpg
- `geography-games.webp`: https://geography-games.workbook.co.il/og/geography-games-card.jpg
- `science-games.webp`: https://science-games.workbook.co.il/og/science-games-card.jpg
- `english-games.webp`: https://english-games.workbook.co.il/og/english-games-card.jpg
