# Contributing to BloodFolio

## Submit a project

Add `blood` to the topics on your public GitHub repository. In **About**, click the
gear, enter the topic, press Enter and save. BloodFolio searches for the topic every hour.
GitHub indexing and scheduled runs can take longer.

Alternatively, use [Submit project](https://github.com/bloodfolio/bloodfolio/issues/new?template=project.yml).
Paste the repository URL and click **Create**. One method is enough.

Include a description, a root `package.blood` and links to your Blood source in the project README.
If your project uses a different layout, explain it in the issue. See the
[listing rules](README.md#how-review-works) for details. A badge is optional.

For a manually reviewed listing, add one `"owner/repository": "Category"` entry to `projects.json`.
Avoid reformatting other entries: the first registry commit determines the New badge.
Leave `auto-projects.json` to the submission workflow unless correcting a listing.

## Change the site

1. Follow the [local build instructions](README.md#local-build). Edit the sources; `dist/` is generated.
2. Keep build logic in Blood, browser behavior in `ui/`, and shared design values in `ui/tokens.css`.
   Use English for interface text. Preserve keyboard navigation and reduced-motion support.
3. Treat repository metadata as text. Keep it in the JSON data block and use `textContent` for display.
   Never execute submitted code or add third-party scripts to the generated page.
4. Run `blood check`, `blood lint`, `blood test`, `blood run`, `node scripts/prepare-page.mjs`,
   `node --test scripts/submission.test.mjs scripts/discover.test.mjs` and `node scripts/ui.test.mjs`.
   If changing artwork or listings, run `node scripts/links.mjs` as well.
5. Open a pull request describing the change and checks. For interface changes, include narrow and wide
   screenshots. Keep unrelated registry edits in a separate pull request.
