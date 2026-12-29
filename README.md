# BloodFolio
Discover apps built with Blood and track their GitHub activity, releases and open issues.

[Submit a project](https://github.com/bloodfolio/bloodfolio/issues/new?template=project.yml)
or add a public `owner/repo` and category to `projects.json` in a pull request.
Maintainers check that the project uses Blood before merging. The directory never runs submitted code.
Opening, editing or reopening a submission triggers a GitHub Actions check. Invalid URL formats
and duplicates close automatically. Unreachable repositories, forks, archived projects, incomplete
forms and uncertain scans remain open for review. Correct a rejected submission and reopen it to retry.

Automatic listings require a public, non-fork project with a description, category, explanation
(20 characters excluding links), a repository source link and a root `package.blood` with a package name.
The check reads up to three of the largest eligible `.blood` files (root or `src/`, up to 256 KiB each).
One must have at least 200 characters, a namespace and a function declaration. This heuristic cannot
prove that the project builds. No submitted code is run. The bot records matches in `auto-projects.json`
and closes the issue. The next successful hourly build includes them. Maintainers can remove entries
there or override categories in `projects.json`.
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

- `sync.ps1` fetches GitHub metadata for `projects.json` and `auto-projects.json` into `snapshot.json`.
- `main.blood` classifies activity and builds `dist/index.html` from the snapshot and UI sources.
- `template.html` defines the markup, `styles.css` defines shared design tokens in `:root` and component styles,
  and `app.js` handles rendering and interaction.

Run `blood run` after editing the sources. The generated HTML is overwritten on each build.

Released under the MIT license.
