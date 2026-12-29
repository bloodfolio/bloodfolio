# BloodFolio
Discover apps built with Blood and track their GitHub activity, releases and open issues.

[Submit a project](https://github.com/bloodfolio/bloodfolio/issues/new?template=project.yml)
or add a public `owner/repo` and category to `projects.json` in a pull request.
Maintainers check that the project uses Blood before merging. The directory never runs submitted code.
Opening, editing or reopening a submission triggers a GitHub Actions check. Invalid URL formats
and duplicates close automatically. Unreachable repositories, forks, archived projects, incomplete
forms and uncertain scans remain open for review. Correct a rejected submission and reopen it to retry.

Paste just the public GitHub repository URL and click Create. GitHub provides the repository name,
description and activity. The bot infers a category from topics, then description, defaulting to Other.
Review candidates require a public, non-fork project with a description and a root `package.blood` with a package name.
The check reads up to three of the largest eligible `.blood` files (root or `src/`, up to 256 KiB each).
One must have at least 200 characters, a namespace and a function declaration. This heuristic cannot
prove that the project builds. No submitted code is run. The bot prepares a change to `auto-projects.json`
on a separate branch and comments with a prefilled pull request link. Check the latest submission and diff,
create the pull request and merge it to publish. The merge closes the issue. Maintainers can remove entries
there or override categories in `projects.json`.
The submission registry stores GitHub's repository ID alongside the category. A refresh skips
submitted listings whose identity or public status no longer matches, including archived projects.
Only curated projects can display external website links. Issue text never becomes page markup.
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
The `logos` map in `ui/projects.js` points to reviewed icon paths in public GitHub repositories.
Browsers load them directly from `raw.githubusercontent.com` with lazy loading and no referrer.
Choose a small SVG or PNG. Missing or blocked artwork falls back to a two-letter monogram.
The decorative header respects reduced motion. Choose grid or list view; the browser remembers your preference.
Bookmarks stay in browser storage. Use the bookmark filter to show favorites and the link button to copy a project URL.
Move across a chart or focus it and use the arrow keys to inspect daily counts.
New marks the first seven days after a project's first registry commit.
Trending ranks net GitHub star changes against a common daily snapshot up to seven UTC days ago.
GitHub Actions retains a rolling history in the `star-history` artifact. Projects without a baseline
appear last. The first day has no ranking.
GitHub Actions requests an hourly refresh;
if a build fails, the previous snapshot stays online.

## Local build

Install Blood 0.0.26 with Clang, PowerShell 7 and an authenticated GitHub CLI.
With Node.js 22 or later, run `pwsh -File sync.ps1`, `blood test`, `blood run`, then `node scripts/prepare-page.mjs`.
Open `dist/index.html` directly in Chrome or Edge. Some embedded file previews block external images.

## Source layout

- `sync.ps1` fetches GitHub metadata for `projects.json` and `auto-projects.json` into `snapshot.json`.
- `main.blood` classifies activity and builds `dist/index.html` from the snapshot and UI sources.
- `template.html` defines the markup. `ui/tokens.css` holds the theme and `styles.css` applies it.
- Blood combines the browser sources in `ui/` in order: project data and branding, controls,
  activity charts, details and routing, then directory rendering. They share one script scope.
- `scripts/prepare-page.mjs` validates the generated file and sets the script policy.

Run `node scripts/ui.test.mjs` after the build to check the page in headless Chrome or Edge.
Set `BROWSER_BIN` to the browser executable if needed. See [Contributing](CONTRIBUTING.md).

After editing the sources, run `blood run` and `node scripts/prepare-page.mjs`. The final step checks the
generated JSON and adds a Content Security Policy allowing only the bundled application script by hash.
The generated HTML is overwritten on each build.

Released under the MIT license.
