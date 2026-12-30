$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$rawRegistry = & ./target/core registry
if ($LASTEXITCODE) { throw "Blood rejected the project registry" }
$projects = $rawRegistry | ConvertFrom-Json -AsHashtable
$query = @'
query($owner:String!, $name:String!) {
  repository(owner:$owner, name:$name) {
    id visibility isFork isDisabled nameWithOwner description stargazerCount isArchived hasIssuesEnabled homepageUrl forkCount
    licenseInfo { spdxId }
    closed: issues(states:CLOSED) { totalCount }
    pullRequests(states:OPEN) { totalCount }
    issues(states:OPEN) { totalCount }
    latestRelease { tagName publishedAt }
    releases(first: 5, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { tagName } }
    defaultBranchRef { target { ... on Commit { committedDate messageHeadline DAILY } } }
  }
}
'@
$now = [DateTimeOffset]::UtcNow
$today = $now.ToString('yyyy-MM-dd')
$history = @{}
if (Test-Path star-history.json) {
    $history = Get-Content star-history.json -Raw | ConvertFrom-Json -AsHashtable
}
foreach ($key in @($history.Keys)) {
    if ($key -lt $now.AddDays(-7).ToString('yyyy-MM-dd')) { $history.Remove($key) }
}
if (!$history.Contains($today)) { $history[$today] = @{} }
$added = @{}
git log --reverse --format='%ct' -p -- projects.json auto-projects.json listings/ | ForEach-Object {
    if ($_ -match '^\d+$') { $stamp = [long]$_ }
    elseif ($_ -match '^\+\s*"([^"]+/[^"]+)"\s*:' -and !$added.ContainsKey($Matches[1])) {
        $added[$Matches[1]] = $stamp
    }
}
$days = 13..0 | ForEach-Object {
    $start = $now.UtcDateTime.Date.AddDays(-$_)
    $end = $start.AddDays(1).AddSeconds(-1)
    'd{0}:history(first:1,since:"{1:s}Z",until:"{2:s}Z"){{totalCount}}' -f $_,$start,$end
}
$query = $query.Replace('DAILY', ($days -join ' '))
$rows = foreach ($repo in $projects.Keys) {
    $id = $projects[$repo].id
    $owner, $name = $repo.Split('/')
    $raw = gh api graphql -f query=$query -f owner=$owner -f name=$name
    if ($LASTEXITCODE) {
        if ($id) { Write-Warning "Skipping unavailable submission: $repo"; continue }
        throw "GitHub query failed for $repo"
    }
    $r = ($raw | ConvertFrom-Json -AsHashtable).data.repository
    $date = $r.defaultBranchRef.target.committedDate
    if ($id -and (!$date -or $r.nameWithOwner -ne $repo -or
        !$r.id -or $r.id -cne $id -or $r.visibility -ne 'PUBLIC' -or
        $r.isFork -or $r.isDisabled -or $r.isArchived)) {
        Write-Warning "Skipping submission pending identity or status review: $repo"
        continue
    }
    if (!$date) { throw "No default branch commit: $repo" }
    $contributorsJson = gh api "repos/$repo/contributors?per_page=5" 2>$null
    $contributors = if ($LASTEXITCODE -eq 0 -and $contributorsJson) {
        ($contributorsJson | ConvertFrom-Json) | ForEach-Object { $_.login } | Where-Object { $_ -match '^[\w-]+$' }
    }
    $readme = ''
    if (!$id) {
        $readmeJson = gh api "repos/$repo/readme" 2>$null
        if ($LASTEXITCODE -eq 0 -and $readmeJson) {
            $document = $readmeJson | ConvertFrom-Json
            if ($document.encoding -eq 'base64' -and $document.size -le 65536) {
                $text = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($document.content)).Trim()
                $readme = $text.Substring(0, [Math]::Min(600, $text.Length))
                if ($text.Length -gt 600) { $readme += '…' }
            }
        }
    }
    $history[$today][$repo] ??= $r.stargazerCount
    [ordered]@{
        repo = $r.nameWithOwner
        category = $projects[$repo].category
        description = [string]$r.description
        stars = $r.stargazerCount
        added = [long]$added[$repo]
        website = if (!$id) { [string]$r.homepageUrl } else { '' }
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
        versions = @($r.releases.nodes | ForEach-Object { [string]$_.tagName })
        contributors = @($contributors | Where-Object { $_ })
        readme = $readme
    }
}
ConvertTo-Json -InputObject @($rows) -Depth 3 | Set-Content snapshot.json -Encoding utf8NoBOM
ConvertTo-Json -InputObject $history -Depth 3 | Set-Content star-history.json -Encoding utf8NoBOM
