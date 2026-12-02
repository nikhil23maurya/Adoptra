$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$currentBranch = git -C $projectRoot branch --show-current
if ($currentBranch -ne 'feature/adoptra-decision-intelligence') { throw 'This launcher is restricted to the Decision Intelligence branch.' }
if (!(Test-Path -LiteralPath (Join-Path $projectRoot 'dist/index.html'))) { throw 'Run npm run build first.' }
if (!(Test-Path -LiteralPath (Join-Path $projectRoot '.env'))) { throw 'The isolated local .env is missing.' }
$localSettings = Get-Content -LiteralPath (Join-Path $projectRoot '.env') -Raw
foreach ($expected in @('PORT=4322','HOST=127.0.0.1','APP_ORIGIN=http://localhost:4322','DATA_DIR=data/decision-intelligence','SESSION_COOKIE_NAME=adoptra_decision_intelligence','COOKIE_SECURE=false')) {
  if ($localSettings -notmatch ('(?m)^' + [regex]::Escape($expected) + '\r?$')) { throw "Missing isolated configuration: $expected" }
}
if (Get-NetTCPConnection -State Listen -LocalPort 4322 -ErrorAction SilentlyContinue) { throw 'Port 4322 is already in use. Stop the Decision Intelligence instance before restarting.' }
$outputDirectory = Join-Path $projectRoot 'output/decision-intelligence'
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
$nodePath = (Get-Command node).Source
$instance = Start-Process -FilePath $nodePath -ArgumentList @('--import','tsx',(Join-Path $projectRoot 'server/index.ts'),'--production') -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $outputDirectory 'server.log') -RedirectStandardError (Join-Path $outputDirectory 'server-error.log') -PassThru
@{ pid=$instance.Id; root=$projectRoot; branch=$currentBranch; port=4322; database=(Join-Path $projectRoot 'data/decision-intelligence/diffra.sqlite'); startedAt=(Get-Date).ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $outputDirectory 'process.json')
Write-Output "Decision Intelligence started: PID $($instance.Id), http://localhost:4322"
