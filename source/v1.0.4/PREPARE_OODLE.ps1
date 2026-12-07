$ErrorActionPreference = 'Stop'
$cache = Join-Path $env:LOCALAPPDATA 'SST-NITOKIN\FlagFix'
New-Item -ItemType Directory -Force -Path $cache | Out-Null
$dest = Join-Path $cache 'oo2core_9_win64.dll'
$sha = '6F5D41A7892EA6B2DB420F2458DAD2F84A63901C9A93CE9497337B16C195F457'
if ((Test-Path -LiteralPath $dest -PathType Leaf) -and (Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash -eq $sha) { Write-Host 'Oodle already verified.'; exit 0 }
Write-Host 'This will download Oodle 2.9.10 x64 from the same source used by the NITOKIN RU v1.7 build.'
Write-Host 'The file is accepted only if its SHA-256 matches the pinned value. No game files will be touched.'
if ((Read-Host 'Continue? [Y/N]') -notmatch '^[Yy]$') { exit 1 }
$tmp = Join-Path $cache ('oodle-' + [Guid]::NewGuid().ToString('N') + '.tmp')
try {
 [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
 Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/WorkingRobot/OodleUE/main/Engine/Source/Programs/Shared/EpicGames.Oodle/Sdk/2.9.10/win/redist/oo2core_9_win64.dll' -OutFile $tmp
 if ((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne $sha) { throw 'Oodle SHA-256 mismatch; decoder rejected.' }
 Move-Item -LiteralPath $tmp -Destination $dest -Force
 Write-Host 'Verified Oodle ready. Start Flag Fix v0.1.3.' -ForegroundColor Green
} finally { if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force } }
