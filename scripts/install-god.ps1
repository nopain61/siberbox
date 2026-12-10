# SiberBox // GOD Terminal Menu Global Installer (Windows)
# Run once after cloning the repo so `god` works from any terminal directory.
$ErrorActionPreference = "Stop"

$scriptPath = Join-Path $PSScriptRoot "god.ps1"
if (-not (Test-Path $scriptPath)) {
    Write-Error "god.ps1 bulunamadi: $scriptPath"
    exit 1
}

# 1. Allow local PowerShell profile scripts for CurrentUser
try {
    Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
} catch {}

# 2. Create %USERPROFILE%\bin\god.cmd and add to User PATH
$binDir = Join-Path $env:USERPROFILE "bin"
New-Item -ItemType Directory -Force -Path $binDir | Out-Null
$cmdContent = "@echo off`r`npowershell -NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`" %*`r`n"
Set-Content -Path (Join-Path $binDir "god.cmd") -Value $cmdContent -Encoding ASCII

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if (-not $userPath) { $userPath = "" }
if ($userPath.Split(";") -notcontains $binDir) {
    $newPath = ($userPath.TrimEnd(";") + ";" + $binDir).TrimStart(";")
    [Environment]::SetEnvironmentVariable("Path", $newPath, "User")
}

# 3. Register `function god` in PowerShell 5.1 & PowerShell 7+ profiles
$profileLine = "function god { . `"$scriptPath`" @args }"
$profiles = @(
    (Join-Path $env:USERPROFILE "Documents\WindowsPowerShell\Microsoft.PowerShell_profile.ps1"),
    (Join-Path $env:USERPROFILE "Documents\PowerShell\Microsoft.PowerShell_profile.ps1")
)
foreach ($prof in $profiles) {
    New-Item -ItemType Directory -Force -Path (Split-Path $prof -Parent) | Out-Null
    $existing = if (Test-Path $prof) { Get-Content $prof -Raw } else { "" }
    if ($existing -notmatch "function\s+god\b") {
        Add-Content -Path $prof -Value "`n# SiberBox GOD Terminal Menu`n$profileLine"
    }
}

Write-Host "`n[OK] 'god' komutu global olarak kuruldu!" -ForegroundColor Green
Write-Host "Yeni bir terminal acip 'god' yazabilir veya bu terminalde '. `$PROFILE; god' calistirabilirsin." -ForegroundColor Cyan
