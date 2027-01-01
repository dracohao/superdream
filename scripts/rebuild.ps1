#requires -Version 7.2
[CmdletBinding()]
param(
    [ValidateSet('iphone','universal','both')][string]$Variant='both',
    [switch]$CheckOnly,
    [long]$ResumeRun
)
$ErrorActionPreference = 'Stop'
$repo = 'dracohao/superdream'
$branch = 'build/ipad-unsigned'
$oldPath = $env:PATH
$oldToken = $env:GH_TOKEN
$oldInteractive = $env:GCM_INTERACTIVE
function Invoke-Checked {
    param([string]$Program, [Parameter(ValueFromRemainingArguments)] [string[]]$Parameters)
    & $Program @Parameters
    if ($LASTEXITCODE -ne 0) { throw "$Program failed ($LASTEXITCODE)" }
}
Push-Location "$PSScriptRoot/.."
try {
    if (!(Get-Command gh -ErrorAction SilentlyContinue)) {
        $env:PATH = "$PWD/../gh/bin;$oldPath"
    }
    if ((Invoke-Checked git remote get-url origin) -ne "https://github.com/$repo.git" -or
        (Invoke-Checked git remote get-url upstream) -ne 'https://github.com/achimala/superdream.git') {
        throw 'Unexpected Git remote'
    }
    $env:GCM_INTERACTIVE = 'never'
    gh auth status -h github.com *> $null
    if ($LASTEXITCODE) {
        $credential = "protocol=https`nhost=github.com`n" | git credential fill
        if ($LASTEXITCODE) { throw 'Run gh auth login first' }
        $env:GH_TOKEN = ($credential -match '^password=') -replace '^password=',''
        $credential = $null
    }
    if ((Invoke-Checked gh api user --jq .login) -ne 'dracohao') { throw 'Check GitHub account' }
    if ((Invoke-Checked git branch --show-current) -ne $branch) { throw "Switch to $branch first" }
    if (!(Test-Path logs)) { New-Item -ItemType Directory logs | Out-Null }
    if (!$ResumeRun) {
        if (Invoke-Checked git status --porcelain) { throw 'Commit or stash changes first' }
        Invoke-Checked git fetch upstream main
        Invoke-Checked git fetch origin $branch
        Invoke-Checked git merge-base --is-ancestor "origin/$branch" HEAD
        Invoke-Checked git log --oneline HEAD..upstream/main
        Invoke-Checked git diff --stat upstream/main...HEAD
        if ($CheckOnly) { return }
        Invoke-Checked git merge --no-edit upstream/main
        if (!(Select-String -Quiet -SimpleMatch 'TARGETED_DEVICE_FAMILY=1,2' scripts/device.sh)) {
            throw 'Review iPad settings'
        }
        Invoke-Checked python -X utf8 tools/check_source.py
        Invoke-Checked git -c 'credential.helper=' -c 'credential.helper=!gh auth git-credential' push origin "HEAD:$branch"
        $url = Invoke-Checked gh workflow run build-ipa.yml -R $repo --ref $branch -f "variant=$Variant"
        Write-Host $url
        if ($url -notmatch '/runs/(\d+)') { throw 'Check Actions for run ID' }
        $ResumeRun = [long]$Matches[1]
    }
    $id = "$ResumeRun"
    $run = Invoke-Checked gh api "repos/$repo/actions/runs/$id" | ConvertFrom-Json
    if ($run.head_branch -ne $branch -or $run.path -ne '.github/workflows/build-ipa.yml' -or
        $run.event -ne 'workflow_dispatch' -or $run.head_repository.full_name -ne $repo) { throw 'Unexpected run' }
    Invoke-Checked git merge-base --is-ancestor $run.head_sha HEAD
    if ($run.status -ne 'completed') {
        gh run watch $id -R $repo --interval 45 --exit-status
        if ($LASTEXITCODE) { throw "Check $($run.html_url) and retry with -ResumeRun $id" }
    } elseif ($run.conclusion -ne 'success') { throw $run.html_url }
    $stage = "logs/download-$id-$([guid]::NewGuid().ToString('N'))"
    Invoke-Checked gh run download $id -R $repo -n device -D $stage
    Invoke-Checked python scripts/verify_device.py $stage $run.head_sha $id $Variant
    if (Test-Path dist) {
        $backup = "history/$(Get-Date -Format yyyyMMdd-HHmmss-fff)"
        New-Item -ItemType Directory -Force history | Out-Null
        if (Test-Path $backup) { throw 'Backup exists' }
        Move-Item -LiteralPath dist -Destination $backup
    }
    Move-Item -LiteralPath $stage -Destination dist
    Get-Content dist/SHA256SUMS.txt
} finally {
    $env:PATH = $oldPath
    $env:GH_TOKEN = $oldToken
    $env:GCM_INTERACTIVE = $oldInteractive
    Pop-Location
}
