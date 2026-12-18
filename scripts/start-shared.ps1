param([switch]$Configure)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if (!(Test-Path '.venv/Scripts/python.exe') -or !(Test-Path 'frontend/dist/index.html')) {
    throw 'Run scripts/setup.ps1 first.'
}

$tailscale = Join-Path $env:ProgramFiles 'Tailscale/tailscale.exe'
if (!(Test-Path -LiteralPath $tailscale)) {
    throw 'Install Tailscale for Windows and sign in before running this command.'
}
$status = & $tailscale status --json | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $status.BackendState -ne 'Running' -or !$status.Self.DNSName) {
    throw 'Open Tailscale and connect this laptop first.'
}

# This route is private to Tailscale. The laptop app keeps the same SQLite database.
if ($Configure) {
    & $tailscale serve --bg http://127.0.0.1:5180
    if ($LASTEXITCODE -ne 0) { throw 'Finish enabling Tailscale HTTPS, then run this command again.' }
}
$hostname = $status.Self.DNSName.TrimEnd('.')
Write-Host "Beyond Halftime members link: https://$hostname/members"
.venv/Scripts/python.exe -m backend.shared --hostname $hostname
exit $LASTEXITCODE
