$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$recordPath = Join-Path $projectRoot 'output/decision-intelligence/process.json'
if (!(Test-Path -LiteralPath $recordPath)) { throw 'No Decision Intelligence process record exists.' }
$record = Get-Content -LiteralPath $recordPath -Raw | ConvertFrom-Json
if ($record.root -ne $projectRoot -or $record.port -ne 4322) { throw 'The process record does not belong to this worktree.' }
$instance = Get-CimInstance Win32_Process -Filter "ProcessId = $($record.pid)"
if (!$instance) { Write-Output 'The recorded Decision Intelligence instance is already stopped.'; exit }
$listener = Get-NetTCPConnection -State Listen -LocalPort 4322 -ErrorAction SilentlyContinue
if ($listener.OwningProcess -ne $record.pid -or !$instance.CommandLine.Contains($projectRoot)) { throw 'The recorded process no longer matches the Decision Intelligence server. Inspect it manually.' }
Stop-Process -Id $record.pid
Write-Output "Stopped Decision Intelligence PID $($record.pid)."
