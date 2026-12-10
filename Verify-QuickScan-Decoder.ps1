# Verify-QuickScan-Decoder.ps1
# Standalone PowerShell 7 verification for the Zedu Quick Scan decoder.
#
# What it does (non-destructive; it only writes the report file):
#   1. Locates the project folder.
#   2. Checks Node.js / npm.
#   3. Checks the required decoder source files exist.
#   4. Runs the project tests, lint, import checks, and build.
#   5. Runs the ADM decoder regression suite.
#   6. Runs real-file Quick Scan decoding (PDF pages / images) from an input
#      folder, if one is supplied.
#   7. Writes QuickScan_Decoder_Verification_Report.txt and returns a non-zero
#      exit code if any required step fails.
#
# Usage:
#   pwsh -File .\Verify-QuickScan-Decoder.ps1
#   pwsh -File .\Verify-QuickScan-Decoder.ps1 -ProjectRoot "D:\path\to\zedu"
#   pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder ".\quick-scan-input" -MaxPages 50
#
# No IndexedDB data, user files, or source files are modified or deleted.

[CmdletBinding()]
param(
  [string]$ProjectRoot,
  [string]$InputFolder = 'quick-scan-input',
  [int]$MaxPages = 50
)

$ErrorActionPreference = 'Stop'
$script:Report = [System.Collections.Generic.List[string]]::new()
$script:Results = [System.Collections.Generic.List[object]]::new()

function Write-Both([string]$Text = '') {
  Write-Host $Text
  $script:Report.Add([string]$Text)
}

function Resolve-ProjectRoot {
  param([string]$Candidate)
  if ($Candidate) {
    $full = (Resolve-Path -LiteralPath $Candidate -ErrorAction SilentlyContinue)
    if ($full -and (Test-Path -LiteralPath (Join-Path $full 'package.json'))) { return $full.Path }
  }
  $here = $PSScriptRoot
  if ($here -and (Test-Path -LiteralPath (Join-Path $here 'package.json'))) { return $here }
  $parent = Split-Path -Parent $here
  if ($parent -and (Test-Path -LiteralPath (Join-Path $parent 'package.json'))) { return $parent }
  return $null
}

function Invoke-Step {
  param(
    [string]$Name,
    [string]$Exe,
    [string[]]$Arguments,
    [switch]$Optional
  )
  Write-Both ''
  Write-Both "== $Name =="
  try {
    $output = & $Exe @Arguments 2>&1
    $code = if ($null -ne $LASTEXITCODE) { $LASTEXITCODE } else { 0 }
  } catch {
    $output = @($_.Exception.Message)
    $code = 1
  }
  foreach ($line in $output) { Write-Both ([string]$line) }
  if ($code -eq 0) {
    Write-Both "-> PASS"
    $script:Results.Add([pscustomobject]@{ Step = $Name; Status = 'PASS' })
    return $true
  }
  if ($Optional) {
    Write-Both "-> SKIP (optional)"
    $script:Results.Add([pscustomobject]@{ Step = $Name; Status = 'SKIP' })
    return $true
  }
  Write-Both "-> FAIL (exit $code)"
  $script:Results.Add([pscustomobject]@{ Step = $Name; Status = 'FAIL' })
  return $false
}

Write-Both '=============================================================='
Write-Both ' Zedu Quick Scan Decoder - Verification'
Write-Both (" Started: " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
Write-Both '=============================================================='

# --- Project folder ---------------------------------------------------------
$root = Resolve-ProjectRoot -Candidate $ProjectRoot
if (-not $root) {
  Write-Host 'Could not reliably identify the project folder (no package.json found).'
  $answer = Read-Host 'Enter the full path to the project folder'
  $root = Resolve-ProjectRoot -Candidate $answer
}
if (-not $root) {
  Write-Host 'FAIL: project folder not found (package.json missing).'
  exit 1
}
Set-Location -LiteralPath $root
Write-Both ''
Write-Both "Project folder: $root"

# --- Node / npm -------------------------------------------------------------
Write-Both ''
Write-Both '== Environment =='
$node = Get-Command node -ErrorAction SilentlyContinue
$npm = Get-Command npm -ErrorAction SilentlyContinue
$envOk = $true
if ($node) {
  $nodeVersion = (& node --version) 2>&1
  Write-Both "Node.js: $nodeVersion ($($node.Source))"
} else {
  Write-Both 'Node.js: NOT FOUND'
  $envOk = $false
}
if ($npm) {
  $npmVersion = (& npm --version) 2>&1
  Write-Both "npm: $npmVersion ($($npm.Source))"
} else {
  Write-Both 'npm: NOT FOUND'
  $envOk = $false
}
if (-not $envOk) {
  Write-Both ''
  Write-Both 'FAIL: Node.js and npm are required. Install Node.js 20+ and re-run.'
  $reportPath = Join-Path $root 'QuickScan_Decoder_Verification_Report.txt'
  Set-Content -LiteralPath $reportPath -Value ($script:Report -join [Environment]::NewLine) -Encoding UTF8
  Write-Host "Report: $reportPath"
  exit 1
}
if (-not (Test-Path -LiteralPath (Join-Path $root 'node_modules'))) {
  Write-Both ''
  Write-Both 'node_modules not found - running npm install (local dependency install).'
  $installed = Invoke-Step -Name 'npm install' -Exe 'npm' -Arguments @('install','--no-audit','--no-fund')
  if (-not $installed) {
    $reportPath = Join-Path $root 'QuickScan_Decoder_Verification_Report.txt'
    Set-Content -LiteralPath $reportPath -Value ($script:Report -join [Environment]::NewLine) -Encoding UTF8
    Write-Host "Report: $reportPath"
    exit 1
  }
}

# --- Required source files --------------------------------------------------
Write-Both ''
Write-Both '== Required source files =='
$required = @(
  'src/services/pdf-intake.js',
  'src/services/scan-batch.js',
  'src/services/scan-decoder.js',
  'src/services/adm-reader.js',
  'src/services/qr-decode.js',
  'src/services/aruco-fiducials.js',
  'src/services/homography.js',
  'src/services/sheet-intake.js',
  'src/services/omr-reader.js',
  'src/components/answer-key-editor.js',
  'src/views/quick-scan-view.js',
  'tests/adm-reader-scale-selftest.js',
  'tests/quick-scan-workflow-selftest.js',
  'scripts/verify-quickscan-decoder.mjs'
)
$filesOk = $true
foreach ($rel in $required) {
  if (Test-Path -LiteralPath (Join-Path $root $rel)) {
    Write-Both "  OK   $rel"
  } else {
    Write-Both "  MISS $rel"
    $filesOk = $false
  }
}
if ($filesOk) {
  Write-Both '-> PASS'
  $script:Results.Add([pscustomobject]@{ Step = 'Required source files'; Status = 'PASS' })
} else {
  Write-Both '-> FAIL'
  $script:Results.Add([pscustomobject]@{ Step = 'Required source files'; Status = 'FAIL' })
}

# --- Real-file input folder -------------------------------------------------
if (-not (Test-Path -LiteralPath $InputFolder)) {
  New-Item -ItemType Directory -Path $InputFolder -Force | Out-Null
  Write-Both ''
  Write-Both "Created input folder: $InputFolder"
  Write-Both 'Place the answer-sheet PDFs/images here and re-run to verify real sheets.'
}

# --- Validation gates -------------------------------------------------------
$allOk = $filesOk
$steps = @(
  @{ Name = 'Project tests (npm test)';        Exe = 'npm'; Args = @('test') },
  @{ Name = 'Lint (npm run lint)';             Exe = 'npm'; Args = @('run','lint') },
  @{ Name = 'Import checks (npm run check)';   Exe = 'npm'; Args = @('run','check') },
  @{ Name = 'Build (npm run build)';           Exe = 'npm'; Args = @('run','build') },
  @{ Name = 'ADM decoder regression suite';    Exe = 'node'; Args = @('tests/adm-reader-scale-selftest.js') },
  @{ Name = 'Real-file Quick Scan decode';     Exe = 'node'; Args = @('scripts/verify-quickscan-decoder.mjs','--input',$InputFolder,'--max-pages',"$MaxPages") }
)
foreach ($step in $steps) {
  $ok = Invoke-Step -Name $step.Name -Exe $step.Exe -Arguments $step.Args
  if (-not $ok) { $allOk = $false }
}

# --- Summary ----------------------------------------------------------------
Write-Both ''
Write-Both '=============================================================='
Write-Both ' SUMMARY'
Write-Both '=============================================================='
foreach ($r in $script:Results) {
  Write-Both ("  {0,-10} {1}" -f $r.Status, $r.Step)
}
Write-Both ''
if ($allOk) {
  Write-Both 'RESULT: PASS'
} else {
  Write-Both 'RESULT: FAIL'
}

$reportPath = Join-Path $root 'QuickScan_Decoder_Verification_Report.txt'
$script:Report.Add('')
$script:Report.Add(("Finished: " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')))
Set-Content -LiteralPath $reportPath -Value ($script:Report -join [Environment]::NewLine) -Encoding UTF8
Write-Host ''
Write-Host "Report saved: $reportPath"

if ($allOk) { exit 0 } else { exit 1 }
