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
The submission workflow creates one `listings/owner~repository.json` file per project.
Keep filenames lowercase and preserve the canonical GitHub name inside the file.

## Remove or restore a listing

For abuse reports, exclusions and pausing new submissions, see [Safety and reporting](SECURITY.md).

Delete only its JSON file in `listings/` through a pull request. For a curated project,
remove its entry in `projects.json`. If both exist, remove both. Keep `listings/.gitkeep`
so the directory remains available even when empty. The next successful deployment
reflects the change. Revert the removal through a pull request to restore the listing.
Keep the original bot discovery issue closed so the hourly search skips that repository.
Manual submissions can still be reviewed. Removing a listing never changes the upstream repository.

## Change the site

1. Follow the [local build instructions](README.md#local-build). Edit the sources; `dist/` is generated.
2. Keep build logic in Blood, browser behavior in `ui/`, and shared design values in `ui/tokens.css`.
   Use English for interface text. Preserve keyboard navigation and reduced-motion support.
3. Treat repository metadata as text. Keep it in the JSON data block and use `textContent` for display.
   Never execute submitted code or add third-party scripts to the generated page.
4. Rebuild the [Blood executable](README.md#local-build) before testing. Run `blood check`, `blood lint`, `blood test`, `blood run`, `node scripts/prepare-page.mjs`,
   `node --test scripts/core.test.mjs scripts/submission.test.mjs scripts/discover.test.mjs` and `node scripts/ui.test.mjs`.
   If changing artwork or listings, run `node scripts/links.mjs` as well.
5. Open a pull request describing the change and checks. For interface changes, include narrow and wide
   screenshots. Keep unrelated registry edits in a separate pull request.
