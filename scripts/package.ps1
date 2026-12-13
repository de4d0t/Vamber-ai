# Packages the Vamber AI Chrome Extension into a distribution ZIP ready for GitHub Release
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir

Set-Location $rootDir

if (-not (Test-Path "manifest.json")) {
    Write-Error "manifest.json not found in $rootDir"
}

$manifest = Get-Content -Raw -Path "manifest.json" | ConvertFrom-Json
$version = $manifest.version
$outputZip = Join-Path $rootDir "vamber-ai-v$version.zip"

Write-Host "Packaging Vamber AI v$version..." -ForegroundColor Cyan

$filesToInclude = @(
    "manifest.json",
    "background.js",
    "audio.html",
    "audio.js",
    "tones.js",
    "capture.js",
    "clipboard.html",
    "clipboard.js",
    "shortcuts.js",
    "inspector-ui.js",
    "probe.js",
    "content.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "options.html",
    "options.css",
    "options.js"
)

Add-Type -AssemblyName System.IO.Compression.FileSystem
$filesToInclude += $manifest.icons.PSObject.Properties.Value
$archive = [IO.Compression.ZipFile]::Open($outputZip + ".tmp", "Create")
try {
    foreach ($file in $filesToInclude) {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $rootDir $file), $file) | Out-Null
    }
} finally {
    $archive.Dispose()
}
Move-Item -LiteralPath ($outputZip + ".tmp") -Destination $outputZip -Force
Write-Host "Package created: $outputZip" -ForegroundColor Green
