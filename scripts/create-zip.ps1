# Script PowerShell : regénère l'archive ZIP complète du projet Syncrolum.
# Exclut node_modules, .next, .turbo, coverage. Place l'archive à côté du projet.
#
# Usage :
#   .\scripts\create-zip.ps1

param(
    [string]$OutputPath = ".\syncrolum-complete.zip"
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Write-Host "Project root: $projectRoot" -ForegroundColor Cyan
Write-Host "Output ZIP:   $OutputPath" -ForegroundColor Cyan

$outAbs = [IO.Path]::GetFullPath((Join-Path $projectRoot $OutputPath))
if (Test-Path $outAbs) {
    Write-Host "Removing existing $outAbs" -ForegroundColor Yellow
    Remove-Item $outAbs -Force
}

$excluded = @('node_modules', '.next', '.turbo', 'coverage', '.vercel')
$items = Get-ChildItem -Path $projectRoot -Force | Where-Object {
    $excluded -notcontains $_.Name -and $_.Name -ne (Split-Path -Leaf $outAbs)
}

Compress-Archive -Path $items.FullName -DestinationPath $outAbs -CompressionLevel Optimal -Force

$info = Get-Item $outAbs
Write-Host "`n✅ ZIP created successfully" -ForegroundColor Green
Write-Host "   Path: $($info.FullName)"
Write-Host "   Size: $([math]::Round($info.Length / 1KB, 1)) KB"
