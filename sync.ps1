$ErrorActionPreference = 'Stop'
$projects = Get-Content projects.json -Raw | ConvertFrom-Json -AsHashtable
$query = @'
query($owner:String!, $name:String!) {
  repository(owner:$owner, name:$name) {
    nameWithOwner description stargazerCount isArchived hasIssuesEnabled
    issues(states:OPEN) { totalCount }
    latestRelease { tagName publishedAt }
    defaultBranchRef { target { ... on Commit { committedDate } } }
  }
}
'@
$now = [DateTimeOffset]::UtcNow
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
