# BloodFolio
Discover apps built with Blood and track their GitHub activity, releases and open issues.

[Submit a project](https://github.com/bloodfolio/bloodfolio/issues/new?template=project.yml)
or add a public `owner/repo` and category to `projects.json` in a pull request.
Maintainers check that the project uses Blood before merging. The directory never runs submitted code.
Opening, editing or reopening a submission triggers a GitHub Actions comment. It checks visibility,
duplicate listings, archive status and `.blood` filenames on the default branch. A manifest alone
does not count. File names are only a hint: a maintainer reviews the source and merges `projects.json`.
Run `node --test scripts/submission.test.mjs` to test these checks without posting a comment.

## Activity

The last commit on the default branch determines the label: Active (under 7 days),
Recent (7–30 days), Quiet (31–90 days), Dormant (over 90 days). Archived takes precedence.
These labels describe commit frequency, not support commitments. Open issues exclude pull requests.
Project health shows days with commits over the last 14 UTC days, issue totals and release information.
The release statistic counts projects whose latest GitHub release was published in that window.
Share a project with `https://bloodfolio.com/#/owner/repo`. Each chart counts commits on the default
branch by UTC day, including today, scaled to the project's busiest day in that period.
Select a project to view the latest commit message, issue counts, license and links.
The `logos` map in `app.js` points to reviewed icon paths in public GitHub repositories.
Browsers load them directly from `raw.githubusercontent.com` with lazy loading and no referrer.
Choose a small SVG or PNG. Missing or blocked artwork falls back to a two-letter monogram.
The decorative header respects reduced motion. Choose grid or list view; the browser remembers your preference.
GitHub Actions requests an hourly refresh;
if a build fails, the previous snapshot stays online.

## Local build

Install Blood 0.0.26 with Clang, PowerShell 7 and an authenticated GitHub CLI.
Run `pwsh -File sync.ps1`, `blood test`, then `blood run`.
Open `dist/index.html` directly in Chrome or Edge. Some embedded file previews block external images.

## Source layout

- `sync.ps1` fetches GitHub metadata for `projects.json` into `snapshot.json`.
- `main.blood` classifies activity and builds `dist/index.html` from the snapshot and UI sources.
- `template.html` defines the markup, `styles.css` defines shared design tokens in `:root` and component styles,
  and `app.js` handles rendering and interaction.

Run `blood run` after editing the sources. The generated HTML is overwritten on each build.

Released under the MIT license.
