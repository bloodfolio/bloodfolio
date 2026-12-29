$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$projects = Get-Content projects.json -Raw | ConvertFrom-Json -AsHashtable
$automatic = @{}
foreach ($file in Get-ChildItem listings -Filter '*.json' -File) {
    $entry = Get-Content -LiteralPath $file.FullName -Raw | ConvertFrom-Json -AsHashtable
    $name = $file.BaseName.Replace('~','/')
    if ($entry.Count -ne 1 -or $name -notin $entry.Keys) { throw "Invalid listing: $file" }
    $key = @($entry.Keys)[0]
    $automatic[$key] = $entry[$key]
}
$curated = @($projects.Keys)
foreach ($key in $automatic.Keys) {
    if ($key -notin $curated) { $projects[$key] = $automatic[$key].category }
}
$query = @'
query($owner:String!, $name:String!) {
  repository(owner:$owner, name:$name) {
    id visibility isFork isDisabled nameWithOwner description stargazerCount isArchived hasIssuesEnabled homepageUrl forkCount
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
$today = $now.ToString('yyyy-MM-dd')
$history = @{}
if (Test-Path star-history.json) {
    $history = Get-Content star-history.json -Raw | ConvertFrom-Json -AsHashtable
}
foreach ($key in @($history.Keys)) {
    if ($key -lt $now.AddDays(-7).ToString('yyyy-MM-dd')) { $history.Remove($key) }
}
$baseline = $history.Keys | Where-Object { $_ -lt $today } | Sort-Object | Select-Object -First 1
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
    if ($repo -notmatch '^[\w.-]+/[\w.-]+$') { throw "Invalid repository: $repo" }
    $owner, $name = $repo.Split('/')
    $raw = gh api graphql -f query=$query -f owner=$owner -f name=$name
    if ($LASTEXITCODE) {
        if ($repo -notin $curated) { Write-Warning "Skipping unavailable submission: $repo"; continue }
        throw "GitHub query failed for $repo"
    }
    $r = ($raw | ConvertFrom-Json -AsHashtable).data.repository
    $date = $r.defaultBranchRef.target.committedDate
    if ($repo -notin $curated -and (!$date -or $r.nameWithOwner -ne $repo -or
        !$r.id -or $r.id -cne $automatic[$repo].id -or $r.visibility -ne 'PUBLIC' -or
        $r.isFork -or $r.isDisabled -or $r.isArchived)) {
        Write-Warning "Skipping submission pending identity or status review: $repo"
        continue
    }
    if (!$date) { throw "No default branch commit: $repo" }
    $history[$today][$repo] ??= $r.stargazerCount
    $comparable = $baseline -and $history[$baseline].Contains($repo)
    [ordered]@{
        repo = $r.nameWithOwner
        category = $projects[$repo]
        description = [string]$r.description
        stars = $r.stargazerCount
        baseline = if ($comparable) { $baseline } else { '' }
        previous = if ($comparable) { $history[$baseline][$repo] } else { 0 }
        added = [long]$added[$repo]
        website = if ($repo -in $curated) { [string]$r.homepageUrl } else { '' }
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
ConvertTo-Json -InputObject $history -Depth 3 | Set-Content star-history.json -Encoding utf8NoBOM
