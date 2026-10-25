param(
  [string]$Source,
  [string]$Output
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $Source) { $Source = Join-Path $repoRoot '_data\knowledge-map.xmind' }
if (-not $Output) { $Output = Join-Path $repoRoot 'assets\data\personal-mindmap.json' }

if (-not (Test-Path -LiteralPath $Source -PathType Leaf)) {
  throw "XMind source file was not found: $Source"
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($Source)
try {
  $entry = $archive.GetEntry('content.json')
  if (-not $entry) { throw 'content.json was not found in the XMind archive.' }

  $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
  try { $content = $reader.ReadToEnd() | ConvertFrom-Json }
  finally { $reader.Dispose() }
}
finally {
  $archive.Dispose()
}

$sheet = @($content)[0]
if (-not $sheet.rootTopic) { throw 'The XMind file does not contain a root topic.' }

$script:topicCount = 0
function Convert-Topic([object]$topic) {
  $script:topicCount++
  $children = @()
  $childrenProperty = $topic.PSObject.Properties['children']
  $attachedProperty = if ($childrenProperty -and $childrenProperty.Value) {
    $childrenProperty.Value.PSObject.Properties['attached']
  } else { $null }
  if ($attachedProperty -and $attachedProperty.Value) {
    foreach ($child in @($attachedProperty.Value)) {
      $children += ,(Convert-Topic $child)
    }
  }

  $result = [ordered]@{
    id       = [string]$topic.id
    title    = [string]$topic.title
    children = $children
  }
  $hrefProperty = $topic.PSObject.Properties['href']
  if ($hrefProperty -and $hrefProperty.Value) { $result.href = [string]$hrefProperty.Value }
  return [pscustomobject]$result
}

$webTree = Convert-Topic $sheet.rootTopic
$outputDirectory = Split-Path -Parent $Output
if (-not (Test-Path -LiteralPath $outputDirectory)) {
  New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
}

$json = $webTree | ConvertTo-Json -Depth 100
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($Output, $json, $utf8)

$sourceSize = (Get-Item -LiteralPath $Source).Length
Write-Host "Knowledge map synced: $script:topicCount topics ($sourceSize bytes)"
Write-Host "  Source: $Source"
Write-Host "  Output: $Output"
