<#
.SYNOPSIS
    从 NextDoc4j/nextdoc4j 的 nextdoc4j-ui 子目录同步到本仓库的 web/（git subtree）。

.DESCRIPTION
    1. 克隆/更新上游仓库到缓存目录（默认与所选源对应）
    2. 用 git subtree split 拆出只含 nextdoc4j-ui 的 ui-only 分支
    3. 备份本地 web/.env.development（本地调试配置）
    4. git subtree pull --prefix=web --squash
    5. 恢复 web/.env.development
    6. 可选执行 pnpm install + pnpm check

.PARAMETER Source
    上游源：github（默认）或 gitee。

.PARAMETER UpstreamDir
    上游仓库缓存目录，默认与所选源对应。

.PARAMETER UpstreamUrl
    上游仓库地址，默认随 Source 决定。

.PARAMETER UpstreamBranch
    上游分支，默认 master。

.PARAMETER SkipCheck
    跳过 pnpm install / pnpm check。

.EXAMPLE
    pwsh ./scripts/pull-upstream-ui.ps1

.EXAMPLE
    pwsh ./scripts/pull-upstream-ui.ps1 -Source gitee -SkipCheck
#>
[CmdletBinding()]
param(
    [ValidateSet('github', 'gitee')]
    [string] $Source = 'github',
    [string] $UpstreamDir = '',
    [string] $UpstreamUrl = '',
    [string] $UpstreamBranch = 'master',
    [switch] $SkipCheck
)

$ErrorActionPreference = 'Stop'

$env:GIT_TERMINAL_PROMPT = '0'
$env:GIT_HTTP_LOW_SPEED_LIMIT = '1000'
$env:GIT_HTTP_LOW_SPEED_TIME = '30'

function Invoke-Git {
    param([Parameter(Mandatory)][string[]] $Arguments)
    & git @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "git $($Arguments -join ' ') failed with exit code $LASTEXITCODE"
    }
}

$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $repoRoot '.git'))) {
    throw "Script must be run inside the doc4nestjs repository (got $repoRoot)."
}

if (-not $UpstreamUrl) {
    $UpstreamUrl = if ($Source -eq 'gitee') {
        'https://gitee.com/nextdoc4j/nextdoc4j.git'
    } else {
        'https://github.com/NextDoc4j/nextdoc4j.git'
    }
}
if (-not $UpstreamDir) {
    $cacheName = if ($Source -eq 'gitee') { 'nd4j-upstream-gitee' } else { 'nd4j-upstream' }
    $UpstreamDir = Join-Path $env:TEMP $cacheName
}

$envBackup = Join-Path $repoRoot 'web/.env.development'
$backupPath = Join-Path $env:TEMP 'doc4nestjs-env-development.bak'

Push-Location $repoRoot
try {
    # 检查工作区是否干净，避免 subtree 合并覆盖未提交的改动
    $pending = @(git status --porcelain)
    if ($pending.Count -gt 0) {
        throw "Working tree is not clean. Commit or stash changes before syncing:"
    }

    Write-Host "[1/6] Preparing upstream cache: $UpstreamDir" -ForegroundColor Cyan
    if (-not (Test-Path -LiteralPath (Join-Path $UpstreamDir '.git'))) {
        if (Test-Path -LiteralPath $UpstreamDir) {
            Remove-Item -LiteralPath $UpstreamDir -Recurse -Force
        }
        try {
            Invoke-Git @('clone', '--progress', $UpstreamUrl, $UpstreamDir)
        }
        catch {
            Write-Warning 'If GitHub is unreachable, try -Source gitee.'
            throw
        }
    }

    Push-Location $UpstreamDir
    try {
        Write-Host "[2/6] Updating upstream $UpstreamBranch" -ForegroundColor Cyan
        Invoke-Git @('fetch', '--quiet', 'origin', $UpstreamBranch)
        Invoke-Git @('checkout', '--quiet', '-B', $UpstreamBranch, "origin/$UpstreamBranch")
        Invoke-Git @('pull', '--quiet', '--ff-only', 'origin', $UpstreamBranch)

        Write-Host "[3/6] Splitting nextdoc4j-ui -> ui-only" -ForegroundColor Cyan
        Invoke-Git @('checkout', '--quiet', $UpstreamBranch)
        Invoke-Git @('branch', '-D', 'ui-only') 2>$null
        Invoke-Git @('subtree', 'split', '--prefix=nextdoc4j-ui', '-b', 'ui-only')
        $splitSha = (Invoke-Git @('rev-parse', 'ui-only')).Trim()
        Write-Host "      ui-only = $splitSha" -ForegroundColor DarkGray
    }
    finally {
        Pop-Location
    }

    Write-Host "[4/6] Backing up local web/.env.development" -ForegroundColor Cyan
    if (Test-Path -LiteralPath $envBackup) {
        [IO.File]::WriteAllBytes($backupPath, [IO.File]::ReadAllBytes($envBackup))
    }

    Write-Host "[5/6] git subtree pull --prefix=web --squash" -ForegroundColor Cyan
    try {
        Invoke-Git @('subtree', 'pull', '--prefix=web', $UpstreamDir, 'ui-only', '--squash')
    }
    catch {
        Write-Warning "subtree pull failed or conflicted. Local .env.development was restored; resolve conflicts manually."
        throw
    }
    finally {
        if (Test-Path -LiteralPath $backupPath) {
            [IO.File]::WriteAllBytes($envBackup, [IO.File]::ReadAllBytes($backupPath))
            Remove-Item -LiteralPath $backupPath -Force
        }
    }

    if (-not $SkipCheck) {
        Write-Host "[6/6] pnpm install + pnpm check" -ForegroundColor Cyan
        & pnpm install
        if ($LASTEXITCODE -ne 0) { throw "pnpm install failed with exit code $LASTEXITCODE" }
        & pnpm check
        if ($LASTEXITCODE -ne 0) { throw "pnpm check failed with exit code $LASTEXITCODE" }
    }
    else {
        Write-Host '[6/6] Skipped pnpm check' -ForegroundColor DarkGray
    }

    Write-Host ''
    Write-Host 'Sync finished. Review changes and commit:' -ForegroundColor Green
    Write-Host '  git status --short'
    Write-Host '  git add -A'
    Write-Host '  git commit -m "chore: 同步上游 NextDoc4j UI"'
}
finally {
    Pop-Location
}
