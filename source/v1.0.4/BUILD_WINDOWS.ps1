# Windows x64 source builder. Uses an existing Go >= 1.23 or installs a portable
# official Go toolchain after user consent. No admin rights or global PATH changes.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$out = Join-Path $PSScriptRoot 'PCM26_NITOKIN_Russian_Flag_Fix_v1.0.4.exe'
$tempExe = Join-Path $PSScriptRoot ('FlagFix-build-' + [Guid]::NewGuid().ToString('N') + '.exe')
$tools = Join-Path $env:LOCALAPPDATA 'SST-NITOKIN\BuildTools'
$configuredGoRoot = $env:GOROOT
Remove-Item Env:GOROOT -ErrorAction SilentlyContinue
$env:GOTOOLCHAIN = 'local'
$env:GOOS = 'windows'
$env:GOARCH = 'amd64'
$env:CGO_ENABLED = '0'
function Test-Go([string]$path) {
    if (-not $path -or -not (Test-Path -LiteralPath $path -PathType Leaf)) { return $false }
    try {
        $v = & $path version 2>$null
        if ($LASTEXITCODE -eq 0 -and $v -match '\bgo(\d+)\.(\d+)(?:\.\d+)?\s+windows/amd64\b') {
            return ([int]$Matches[1] -gt 1 -or ([int]$Matches[1] -eq 1 -and [int]$Matches[2] -ge 23))
        }
    } catch { }
    return $false
}
function Find-Go {
    $cmd = Get-Command go.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $paths = @()
    if ($cmd) { $paths += $cmd.Source }
    if ($configuredGoRoot) { $paths += (Join-Path $configuredGoRoot 'bin\go.exe') }
    if ($env:ProgramFiles) { $paths += (Join-Path $env:ProgramFiles 'Go\bin\go.exe') }
    $paths += (Join-Path $env:LOCALAPPDATA 'Programs\Go\bin\go.exe')
    if (Test-Path -LiteralPath $tools) {
        $paths += @(Get-ChildItem -LiteralPath $tools -Directory -Filter 'go*' | Sort-Object LastWriteTime -Descending | ForEach-Object { Join-Path $_.FullName 'go\bin\go.exe' })
    }
    foreach ($path in $paths) { if (Test-Go $path) { return $path } }
    return $null
}
function Install-Go {
    Write-Host 'Go 1.23+ was not found. The existing EXE can run without Go.'
    Write-Host 'To rebuild, download the official Windows x64 Go ZIP (internet required).' 
    Write-Host "Portable installation: $tools"
    $answer = Read-Host 'Download and install Go now? [Y/N]'
    if ($answer -notmatch '^(y|yes)$') { throw 'Download cancelled. Existing EXE was not changed.' }
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $releases = Invoke-RestMethod -Uri 'https://go.dev/dl/?mode=json' -UseBasicParsing
    $release = @($releases | Where-Object { $_.stable -eq $true }) | Select-Object -First 1
    if (-not $release) { throw 'No stable Go release returned by go.dev.' }
    $file = @($release.files | Where-Object { $_.os -eq 'windows' -and $_.arch -eq 'amd64' -and $_.kind -eq 'archive' -and $_.filename -match '^go[0-9.]+\.windows-amd64\.zip$' }) | Select-Object -First 1
    if (-not $file -or $file.sha256 -notmatch '^[0-9a-fA-F]{64}$') { throw 'No valid official Windows x64 archive/checksum.' }
    if ($release.version -notmatch '^go[0-9.]+$') { throw 'Unexpected release version.' }
    $target = Join-Path $tools $release.version
    $targetGo = Join-Path $target 'go\bin\go.exe'
    if (Test-Go $targetGo) { return $targetGo }
    if (Test-Path -LiteralPath $target) { throw "A damaged or incomplete toolchain exists: $target. Rename it and retry." }
    New-Item -ItemType Directory -Path $tools -Force | Out-Null
    $stage = Join-Path $tools ('download-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $stage | Out-Null
    try {
        $zip = Join-Path $stage $file.filename
        Write-Host ('Downloading {0} ({1:N0} MB)...' -f $file.filename, ($file.size / 1MB))
        Invoke-WebRequest -Uri ('https://go.dev/dl/' + $file.filename) -OutFile $zip -UseBasicParsing
        if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ine $file.sha256) { throw 'SHA-256 mismatch; archive will not be used.' }
        Write-Host 'SHA-256 verified. Extracting Go...'
        $unpacked = Join-Path $stage 'unpacked'
        Expand-Archive -LiteralPath $zip -DestinationPath $unpacked
        $stageGo = Join-Path $unpacked 'go\bin\go.exe'
        if (-not (Test-Go $stageGo)) { throw 'Downloaded Go compiler failed the version check.' }
        Move-Item -LiteralPath $unpacked -Destination $target
        if (-not (Test-Go $targetGo)) { throw 'Go installation failed.' }
        return $targetGo
    } finally {
        Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
    }
}
try {
    $go = Find-Go
    if (-not $go) { $go = Install-Go }
    # Ensure a portable compiler uses its own bundled GOROOT, not an old global value.
    Remove-Item Env:GOROOT -ErrorAction SilentlyContinue
    Write-Host "Compiler: $go"
    & $go version
    if ($LASTEXITCODE -ne 0) { throw 'Go version check failed.' }
    if (-not (Test-Path -LiteralPath 'app_icon_windows_amd64.syso' -PathType Leaf)) { throw 'Embedded icon resource is missing. Extract the complete source archive.' }
    if (-not (Test-Path -LiteralPath 'web\app.js' -PathType Leaf)) { throw 'Precompiled UI is missing. Extract the complete source archive.' }
    Write-Host 'Building Windows x64 EXE...'
    & $go build -trimpath -ldflags '-s -w -H windowsgui' -o $tempExe .
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $tempExe -PathType Leaf)) { throw 'Go build failed. Existing EXE was not replaced.' }
    if (Test-Path -LiteralPath $out) {
        # Preserve the old EXE until the new file is successfully placed.
        $backup = $tempExe + '.bak'
        try { [IO.File]::Replace($tempExe, $out, $backup) }
        catch { throw ('Cannot replace the EXE. Close the running application and retry. ' + $_.Exception.Message) }
        Remove-Item -LiteralPath $backup -Force -ErrorAction SilentlyContinue
    } else { [IO.File]::Move($tempExe, $out) }
    $sha = (Get-FileHash -LiteralPath $out -Algorithm SHA256).Hash.ToLowerInvariant()
    "$sha  $([IO.Path]::GetFileName($out))" | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'SHA256.txt') -Encoding ASCII
    Write-Host "Build OK: $out" -ForegroundColor Green
    exit 0
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    if (Test-Path -LiteralPath $tempExe) { Remove-Item -LiteralPath $tempExe -Force -ErrorAction SilentlyContinue }
}
