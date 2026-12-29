# BloodFolio
Discover apps built with Blood and track their GitHub activity, releases and open issues.

[Submit a project](https://github.com/bloodfolio/bloodfolio/issues/new?template=project.yml)
or add a public `owner/repo` and category to `projects.json` in a pull request.
Maintainers check that the project uses Blood before merging. The directory never runs submitted code.

## Activity

The last commit on the default branch determines the label: Active (under 7 days),
Recent (7–30 days), Quiet (31–90 days), Dormant (over 90 days). Archived takes precedence.
These labels describe commit frequency, not support commitments. Open issues exclude pull requests.
A dash means GitHub has no latest published release. Each chart counts commits on the default
branch by UTC day, including today, scaled to the project's busiest day in that period.
Select a project to view the latest commit message, issue counts, license and links.
The `logos` map in `template.html` points to reviewed icon paths in public GitHub repositories.
Browsers load them directly from `raw.githubusercontent.com` with lazy loading and no referrer.
Choose a small SVG or PNG. Missing artwork falls back to the project's initial.
The decorative header respects reduced motion. Choose grid or list view; the browser remembers your preference.
GitHub Actions requests an hourly refresh;
if a build fails, the previous snapshot stays online.

## Local build

Install Blood 0.0.26 with Clang, PowerShell 7 and an authenticated GitHub CLI.
Run `pwsh -File sync.ps1`, `blood test`, then `blood run`. Open `dist/index.html`.
PowerShell fetches GitHub metadata, Blood generates the static page, and browser JavaScript handles filtering.
Released under the MIT license.
