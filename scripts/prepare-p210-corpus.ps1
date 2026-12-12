#requires -Version 7.0
<#
.SYNOPSIS
  Safely prepares an EMPTY external P2.10 corpus directory and blank manifest.

.DESCRIPTION
  This script does not capture, import, label, inspect, or upload photographs.
  It refuses repository-internal paths and refuses to overwrite a non-empty
  directory or an existing manifest. Run only after owner/institution approval
  of consent, access, retention, deletion, and backup arrangements.

.EXAMPLE
  pwsh -NoProfile -File .\scripts\prepare-p210-corpus.ps1 -CorpusRoot 'E:\Zedu-Private\P210-Corpus'
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$CorpusRoot,

    [Parameter()]
    [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot)
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$createdCorpusDirectory = $false

function Confirm-OwnerControl {
    param([Parameter(Mandatory = $true)][string]$Prompt)
    $answer = Read-Host "$Prompt (type YES to confirm)"
    return $answer -ceq 'YES'
}

try {
    if (-not (Test-Path -LiteralPath $RepoRoot -PathType Container)) {
        throw "Repository root does not exist: $RepoRoot"
    }
    $resolvedRepo = (Resolve-Path -LiteralPath $RepoRoot).Path
    $repoFull = [IO.Path]::GetFullPath($resolvedRepo).TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
    $candidateFull = [IO.Path]::GetFullPath($CorpusRoot)

    Write-Host ''
    Write-Host 'P2.10 external corpus directory preparation' -ForegroundColor Cyan
    Write-Host "Repository: $repoFull"
    Write-Host "Requested external directory: $candidateFull"
    Write-Host ''
    Write-Host 'This utility creates only an empty directory and a header-only manifest.'
    Write-Host 'It does not collect or process any photographs.'
    Write-Host ''

    $approvals = @(
        'The owner/institution has approved this collection purpose and participant process.',
        'The required participant consent/notice process is approved and will be completed before capture.',
        'Anonymised student codes will be used; names, roll numbers, faces, and direct identifiers will not enter the corpus.',
        'Access is restricted to authorised collection, labelling, and adjudication personnel.',
        'Retention duration and the retention start event are documented.',
        'Deletion by anonymised student code covers source images and derived copies.',
        'Backup location, protection/access controls, and backup expiry/deletion are documented.'
    )

    foreach ($item in $approvals) {
        if (-not (Confirm-OwnerControl -Prompt $item)) {
            throw 'Owner-control confirmation incomplete. No directory or manifest was created.'
        }
    }

    if (-not (Test-Path -LiteralPath $candidateFull)) {
        New-Item -ItemType Directory -Path $candidateFull -Force | Out-Null
        $createdCorpusDirectory = $true
    }
    if (-not (Test-Path -LiteralPath $candidateFull -PathType Container)) {
        throw 'CorpusRoot exists but is not a directory.'
    }

    $resolvedCorpus = (Resolve-Path -LiteralPath $candidateFull).Path
    $corpusFull = [IO.Path]::GetFullPath($resolvedCorpus).TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
    $repoPrefix = $repoFull + [IO.Path]::DirectorySeparatorChar
    $insideRepo = $corpusFull.Equals($repoFull, [StringComparison]::OrdinalIgnoreCase) -or
        $corpusFull.StartsWith($repoPrefix, [StringComparison]::OrdinalIgnoreCase)

    if ($insideRepo) {
        if ($createdCorpusDirectory) {
            Remove-Item -LiteralPath $candidateFull -Force
            $createdCorpusDirectory = $false
        }
        throw 'Unsafe path: the resolved corpus directory is inside the repository checkout. Any newly created empty directory was removed.'
    }

    $items = @(Get-ChildItem -LiteralPath $corpusFull -Force)
    if ($items.Count -gt 0) {
        throw 'The target directory is not empty. Nothing was overwritten; choose a new empty directory.'
    }

    $manifestPath = Join-Path $corpusFull 'manifest.csv'
    if (Test-Path -LiteralPath $manifestPath) {
        throw 'manifest.csv already exists. Nothing was overwritten.'
    }

    $header = 'file,sha256,category,studentId,phone,os,lighting,instrument,printer,paper,copier,capturePath,labellerA,labellerB,labellerATruth,labellerBTruth,adjudicator,adjudicatedTruth'
    [IO.File]::WriteAllText($manifestPath, $header + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))

    Write-Host ''
    Write-Host 'Prepared successfully.' -ForegroundColor Green
    Write-Host "External directory: $corpusFull"
    Write-Host "Blank manifest: $manifestPath"
    Write-Host ''
    Write-Host 'Next: collect only after the approved participant process is in place.'
    Write-Host 'Then populate the manifest, independently label every image, adjudicate disagreements,'
    Write-Host 'and run the repository corpus gate. Do not copy corpus material into the repository.'
    Write-Host ''
    Write-Host 'For the current PowerShell session, set:'
    Write-Host ('$env:ZEDU_CORPUS_DIR = ' + "'" + $corpusFull + "'")
}
catch {
    Write-Error $_
    exit 1
}
