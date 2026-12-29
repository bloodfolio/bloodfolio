$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$projects = Get-Content projects.json -Raw | ConvertFrom-Json -AsHashtable
$query = @'
query($owner:String!, $name:String!) {
  repository(owner:$owner, name:$name) {
    nameWithOwner description stargazerCount isArchived hasIssuesEnabled homepageUrl forkCount
    licenseInfo { spdxId }
    closed: issues(states:CLOSED) { totalCount }
    pullRequests(states:OPEN) { totalCount }
    issues(states:OPEN) { totalCount }
    latestRelease { tagName publishedAt }
    defaultBranchRef { target { ... on Commit { committedDate messageHeadline DAILY } } }
  }
}
'@
$now = [DateTimeOffset]::UtcNow
$days = 13..0 | ForEach-Object {
    $start = $now.UtcDateTime.Date.AddDays(-$_)
    $end = $start.AddDays(1).AddSeconds(-1)
    'd{0}:history(first:1,since:"{1:s}Z",until:"{2:s}Z"){{totalCount}}' -f $_,$start,$end
}
$query = $query.Replace('DAILY', ($days -join ' '))
$rows = foreach ($repo in $projects.Keys) {
    if ($repo -notmatch '^[\w.-]+/[\w.-]+$') { throw "Invalid repository: $repo" }
    $owner, $name = $repo.Split('/')
    $raw = gh api graphql -f query=$query -f owner=$owner -f name=$name
    if ($LASTEXITCODE) { throw "GitHub query failed for $repo" }
    $r = ($raw | ConvertFrom-Json -AsHashtable).data.repository
    $date = $r.defaultBranchRef.target.committedDate
    if (!$date) { throw "No default branch commit: $repo" }
    [ordered]@{
        repo = $r.nameWithOwner
        category = $projects[$repo]
        description = [string]$r.description
        stars = $r.stargazerCount
        website = [string]$r.homepageUrl
        license = [string]$r.licenseInfo.spdxId
        forks = $r.forkCount
        closed = $r.closed.totalCount
        pulls = $r.pullRequests.totalCount
        message = $r.defaultBranchRef.target.messageHeadline
        daily = @(13..0 | ForEach-Object {
            $count = $r.defaultBranchRef.target["d$_"].totalCount
            if ($null -eq $count) { throw "Missing history for $repo" }
            $count
        })
        synced = $now.ToString('o')
        issues = $r.issues.totalCount
        enabled = $r.hasIssuesEnabled
        commit = ([DateTimeOffset]$date).ToString('o')
        release = [string]$r.latestRelease.tagName
        published = if ($r.latestRelease.publishedAt) { ([DateTimeOffset]$r.latestRelease.publishedAt).ToString('o') } else { '' }
        days = [Math]::Max(0, ($now - [DateTimeOffset]$date).Days)
        archived = $r.isArchived
    }
}
ConvertTo-Json -InputObject @($rows) -Depth 3 | Set-Content snapshot.json -Encoding utf8NoBOM
