param([switch]$Members)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if (!(Test-Path '.venv/Scripts/python.exe') -or !(Test-Path 'frontend/dist/index.html')) {
    throw 'Run scripts/setup.ps1 first.'
}
Write-Host 'Beyond Halftime is available on this laptop at http://127.0.0.1:5173'
# Normal launches pair this browser with the laptop workspace. Members mode requires sign-in.
$launchArguments = @()
if ($Members) { $launchArguments += '--members' }
.venv/Scripts/python.exe -m backend.local @launchArguments
exit $LASTEXITCODE

