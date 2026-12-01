param([switch]$Restart,[switch]$Rebuild)
$ErrorActionPreference = 'Stop'
# Preserve the existing managed launcher, process checks and stored data paths.
& (Join-Path $PSScriptRoot 'Start-Diffra.ps1') @PSBoundParameters | ForEach-Object {
  if ($_ -is [string]) { $_ -replace '\bDiffra\b','Adoptra' } else { $_ }
}
