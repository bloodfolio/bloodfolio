[![BloodFolio — Discover projects built with Blood](assets/banner.svg)](https://bloodfolio.com/)

<p align="center">
  <a href="https://bloodfolio.com/"><strong>Explore the directory</strong></a> ·
  <a href="#list-your-project">List your project</a> ·
  <a href="CONTRIBUTING.md">Contribute</a> ·
  <a href="https://bloodfolio.com/terms.html">Terms of Use</a> ·
  <a href="https://bloodfolio.com/terms.html#report">Report abuse</a> ·
  <a href="https://x.com/Bloodfolio">Follow on X</a>
</p>

BloodFolio is an open-source directory of apps, tools and libraries built with
[Blood](https://github.com/anomalyco/blood). Compare recent commits and releases, find projects
in your category and save favorites in your browser. GitHub Actions refreshes the directory hourly.

## List your project

Read the [Terms of Use](https://bloodfolio.com/terms.html) before submitting. A listing is not a security audit.
Check software and its permissions before running it.

**Add the GitHub topic `blood` to your public repository.** No installation or account on BloodFolio is needed.

1. Open your repository on GitHub and click the gear next to **About**.
2. Under **Topics**, type `blood`, press Enter and save.
3. Look for your project in [BloodFolio issues](https://github.com/bloodfolio/bloodfolio/issues).
   The next scheduled search can find it once GitHub indexes the topic.

Prefer a direct submission? [Paste the GitHub URL here](https://github.com/bloodfolio/bloodfolio/issues/new?template=project.yml)
and click **Create**. We fetch the name and description from GitHub and infer the category from
repository topics and the description. Both routes lead to the same review.

### Add a badge

[![BloodFolio — Built with Blood](badge.svg)](https://bloodfolio.com/)

Copy this Markdown into your README. The badge links to the directory. The `blood` topic enables discovery.

```markdown
[![BloodFolio — Built with Blood](https://bloodfolio.com/badge.svg)](https://bloodfolio.com/)
```

Each listing has a dedicated project page at `https://bloodfolio.com/projects/owner/repo/`.
Copy its README badge to link directly to that page and display the latest observed GitHub star count.
Old homepage links of the form `/#/owner/repo` still open the directory dialog.

## How review works

- **Discovery:** The [hourly search](https://github.com/bloodfolio/bloodfolio/actions/workflows/discovery.yml)
  checks public, active, non-fork repositories. It skips listings, pending submissions and previously
  closed discovery issues. Each run samples up to 50 results per search: the `blood` and `blood-lang`
  topics, “written in Blood” in descriptions, and “Blood programming language” in READMEs
  within a rotating creation window. It checks up to 25 repositories with a manifest and proposes
  up to three verified matches. Use the form if your project has a different layout or was missed.
- **Source checks:** The bot looks for a repository description, a root `package.blood` with a name
  and Blood source in the root or `src/`. It reads up to three of the largest eligible source files
  (each at most 256 KiB), looking for a namespace and a function declaration in at least 200 characters.
  Submitted code is never executed. These checks cannot establish that a project builds.
- **Publication:** A match produces a proposed change on a separate branch. A maintainer reviews
  the project and merges the pull request opened by BloodFolio Bot before it appears in the directory. Unclear submissions
  stay open for review. If a closed submission needs another look, update and reopen the issue.

The refresh checks the GitHub ID and public status of submitted projects. It skips moved, archived,
private or replaced repositories. Only curated entries can display external website links.
If a build fails, the previous site remains online.

## Activity

The directory separates **Official repos**, **Community repos** and **Official components**.
Components are first-party packages, examples, tools or branches. Their parent repository
owns the GitHub metrics, so they do not add to project totals, Trending or activity charts.
The [installation guide](https://bloodfolio.com/resources.html#install) links to official setup and caveats.
The [AI agent guide](https://bloodfolio.com/resources.html#agents) collects the official Blood skill, an agent prompt, and upstream examples.

| Label | Latest commit on the default branch |
| --- | --- |
| Active | Less than 7 days ago |
| Recent | 7–30 days ago |
| Quiet | 31–90 days ago |
| Dormant | More than 90 days ago |
| Archived | Marked archived by GitHub, regardless of commit date |

Activity measures commit recency, not a commitment to provide support. Each chart shows 14 UTC days
including today, scaled to that project's busiest day. Hover over a bar or use the arrow keys
to inspect daily totals. Open a project for issues, pull requests, the latest release and license.

**Trending** compares net star changes against a shared snapshot up to seven UTC days ago.
Projects without a baseline appear last. **New** lasts seven days after the first registry commit.
Favorites and layout preferences stay in your browser.
**Blood Pulse** shows how many listed projects had a commit on each of the last 14 UTC days, plus a
release and a recent listing from distinct projects. Blood renders the cards and chart into the page.
Project pages include release tags, contributor names
when GitHub returns them, and a link to the README (with a plain-text excerpt on curated listings).

For announcements from @Bloodfolio after a deployment, see [X announcements](docs/x-announcements.md).

## Local build

Install Blood 0.0.26 with Clang, PowerShell 7, Node.js 22 or later, Python 3 with Pillow, and an authenticated GitHub CLI.

```sh
blood check
blood lint
blood test
blood build -o target/core
pwsh -File sync.ps1
blood run
node scripts/prepare-page.mjs
python scripts/social-cards.py
```

On Windows use `blood build -o target/core.exe`. Rebuild after changing Blood sources.
The executable supports `registry` (validated JSON), `review` (a JSON candidate on stdin)
and the default site build. The review command receives data only; it never compiles submitted projects.

Open `dist/index.html` directly in Chrome or Edge. No local server is needed.
Embedded file previews may block GitHub artwork; a monogram appears when a logo cannot load.

## Source layout

| Source | Responsibility |
| --- | --- |
| `projects.json`, `listings/` | Curated projects and one file per reviewed submission so independent proposals can merge in any order |
| `registry.blood`, `review.blood` | Read and validate listings, reject duplicates and classify candidates |
| `scripts/discover.mjs`, `scripts/submission.mjs` | GitHub search, issue handling, source sampling and review branches |
| `sync.ps1` | Fetch GitHub metadata and update daily star totals |
| `main.blood`, `project.blood` | Calculate activity and Trending, generate the directory, individual pages and sitemap |
| `template.html`, `ui/tokens.css`, `styles.css` | Markup, design tokens and component styles |
| `ui/*.js` | Browser controls, reviewed logo paths, charts and project details |
| `scripts/prepare-page.mjs`, `scripts/social-cards.py` | Validate output, set the script policy and render badges and share images |

Run `node scripts/discover.mjs` for a read-only discovery preview. The discovery and submission
workflows use short-lived GitHub App tokens through OIDC. BloodFolio Bot opens pull requests;
maintainers decide what to merge. See [Contributing](CONTRIBUTING.md) for tests and pull requests.

[MIT license](LICENSE)
