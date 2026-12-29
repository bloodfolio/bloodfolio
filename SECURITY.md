# Safety and reporting

For a vulnerability in BloodFolio, [open a private security report](https://github.com/bloodfolio/bloodfolio/security/advisories/new).
Include the affected page or workflow and a description of the impact. Never send credentials or private data.

For an unsafe, misleading or unwanted listing, [file a public listing report](https://github.com/bloodfolio/bloodfolio/issues/new?template=report.yml).
Include only the public repository URL and a short explanation. Do not attach harmful files.
Report abuse on GitHub to [GitHub Support](https://github.com/contact/report-abuse).

## Maintainer controls

- Set the Actions repository variable `PAUSE_SUBMISSIONS` to `true` to skip new submission and discovery jobs.
  Cancel any running jobs separately. Existing review branches and directory refreshes remain available.
- To remove a listing, follow [Contributing](CONTRIBUTING.md#remove-or-restore-a-listing).
  For a lasting exclusion, edit `moderation.json` in a pull request. Use GitHub logins in `owners`,
  `owner/repository` names in `repositories`, and exact repository node IDs in `ids` for submitted listings.
  Owner and repository names are case-insensitive. Use both name and ID for a submitted repository
  if you want to cover renames and reuse of the same name. The list is public. Do not include sensitive details.
- Verify the next deployment. A failed build leaves the previous site online. A rule takes effect on the
  published directory only after a successful refresh. Revert the rule to undo it.
- Submitted listings are checked again at build time. Selected URL patterns, spam phrases or directional
  controls in descriptions, release tags or commit headlines can temporarily hide a listing. Review build logs
  for `Withheld submitted listing`. The listing can reappear after metadata changes unless explicitly blocked.
  These checks can miss abuse or flag legitimate text. They do not evaluate the safety of software.
