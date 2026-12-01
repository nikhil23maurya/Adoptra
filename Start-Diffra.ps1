param([switch]$Restart,[switch]$Rebuild)
$ErrorActionPreference = 'Stop'
$diffraRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
Push-Location -LiteralPath $diffraRoot
try {
  if (-not (Test-Path -LiteralPath 'node_modules')) { throw 'Install dependencies with npm ci before starting Diffra.' }
  if ($Rebuild -or -not (Test-Path -LiteralPath 'dist/index.html')) { npm run build; if ($LASTEXITCODE -ne 0) { throw 'Application build failed.' } }
  $diffraListener = Get-NetTCPConnection -LocalPort 4310 -State Listen -ErrorAction SilentlyContinue
  if ($diffraListener) {
    if (-not (Test-Path -LiteralPath 'output/server.pid')) { throw 'Port 4310 is already in use. Its process is not managed by this launcher.' }
    $diffraProcessId = [int](Get-Content -LiteralPath 'output/server.pid')
    $diffraProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $diffraProcessId"
    if (-not $diffraProcess -or $diffraListener.OwningProcess -ne $diffraProcessId -or $diffraListener.LocalAddress -ne '127.0.0.1' -or $diffraProcess.CommandLine -notmatch '--import tsx server/index\.ts') { throw 'The listener is not the expected Diffra process. No process was stopped.' }
    $diffraHealth = Invoke-RestMethod -Uri 'http://127.0.0.1:4310/api/health' -TimeoutSec 3
    if ($diffraHealth.product -ne 'Diffra' -or -not $diffraHealth.ok) { throw 'The existing service did not identify itself as Diffra.' }
    if (-not $Restart) {
      if ($diffraProcess.CommandLine -notmatch '--production') { throw 'The development preview is running. Use -Restart to switch to the local release.' }
      Write-Output 'Diffra is ready at http://127.0.0.1:4310'
      return
    }
    $diffraActiveJobs = & node --import tsx scripts/active-jobs.ts
    if ($LASTEXITCODE -ne 0 -or [int]$diffraActiveJobs -ne 0) { throw 'A running analysis prevents a restart. Wait for it to finish.' }
    Stop-Process -Id $diffraProcessId
    Wait-Process -Id $diffraProcessId -Timeout 5 -ErrorAction SilentlyContinue
  }
  New-Item -ItemType Directory -Path (Join-Path $diffraRoot 'output') -Force | Out-Null
  $diffraNode = (Get-Command node -ErrorAction Stop).Source
  $diffraStarted = Start-Process -FilePath $diffraNode -ArgumentList @('--import','tsx','server/index.ts','--production') -WorkingDirectory $diffraRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $diffraRoot 'output/server.log') -RedirectStandardError (Join-Path $diffraRoot 'output/server-error.log') -PassThru
  Set-Content -LiteralPath 'output/server.pid' -Value $diffraStarted.Id
  $diffraDeadline = (Get-Date).AddSeconds(15)
  do {
    Start-Sleep -Milliseconds 400
    $diffraStarted.Refresh()
    if ($diffraStarted.HasExited) { throw 'Diffra did not start. Review output/server-error.log.' }
    try { $diffraReady = Invoke-RestMethod -Uri 'http://127.0.0.1:4310/api/health' -TimeoutSec 1 } catch { $diffraReady = $null }
    if ($diffraReady.ok -and $diffraReady.product -eq 'Diffra') {
      $diffraOwner = Get-NetTCPConnection -LocalPort 4310 -State Listen
      if ($diffraOwner.OwningProcess -ne $diffraStarted.Id) { throw 'The new process does not own the preview port.' }
      Write-Output 'Diffra local release is ready at http://127.0.0.1:4310'
      return
    }
  } while ((Get-Date) -lt $diffraDeadline)
  throw 'Diffra is still starting. Review output/server.log and output/server-error.log.'
} finally { Pop-Location }
