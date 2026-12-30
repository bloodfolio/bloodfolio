# Announce newly listed projects on X

The Pages workflow can post one announcement from `@Bloodfolio` after a project is
publicly visible. The post contains the GitHub repository name and its BloodFolio page URL,
with no third-party description, mentions or media uploads. The workflow never approves listings.

## Enable once an operator approves the spend

X API posting requires an approved developer app and credits. See the
[official pricing](https://docs.x.com/x-api/getting-started/pricing) and set a spending limit
in the X Developer Console. Enable the [automated account label](https://help.x.com/en/using-x/automated-account-labels)
for `@Bloodfolio` where required.

1. Configure an X OAuth 2.0 confidential app (Automated App / Bot), with
   `http://127.0.0.1:8765/callback` as the exact redirect. Save its OAuth client ID
   as the repository Actions variable `X_CLIENT_ID` and the secret as the Actions secret `X_CLIENT_SECRET`.
2. With the same `X_CLIENT_ID` and `X_CLIENT_SECRET` available locally as environment variables,
   set `X_REDIRECT_URI` to `http://127.0.0.1:8765/callback`. Run `node scripts/authorize-x.mjs`
   using your authenticated GitHub CLI. Open the consent link while signed in as `@Bloodfolio`,
   then paste the callback URL into the local terminal even though the callback page does not load.
   The helper stores `X_REFRESH_TOKEN` as a GitHub Actions secret. Do not share the callback in chat.
3. Set `X_SECRET_ROTATION_TOKEN` to a GitHub fine-grained token restricted to
   `bloodfolio/bloodfolio` with **Secrets: Read and write**. The workflow uses it only to save
   the rotated X refresh token. It posts as the X user verified by the API, and stops unless that
   account is `@Bloodfolio`.
4. Set `X_ANNOUNCE_FROM` to the desired UTC activation timestamp in ISO 8601 format.
   Only projects first added to the registry on or after that timestamp are eligible.
   Run `node scripts/announce-x.mjs` with the timestamp in its environment to preview
   candidates without publishing or using X credentials. Set the Actions variable `X_ANNOUNCE`
   to `true` when ready. Set it to `false` to pause future runs.

## Recovery

The job checks each canonical project page before sending, processes at most three
announcements per successful deploy, and records a unique reservation under
`refs/tags/x-announcement/` before every send. That prevents duplicate posts on reruns,
even if the X response is lost. A reservation is not proof that X published the post.
If a run reports an ambiguous outcome, check @Bloodfolio and the Actions logs. Remove
that specific reservation only after confirming that no post exists and that a retry is intended.

If token rotation fails, reauthorize before enabling the workflow again.
