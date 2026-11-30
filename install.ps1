param(
    [string]$InstallRoot = (Join-Path $env:USERPROFILE '.codex\skills'),
    [switch]$SkipSetup
)
$ErrorActionPreference = 'Stop'
$Source = [IO.Path]::GetFullPath($PSScriptRoot)
$Target = [IO.Path]::GetFullPath((Join-Path $InstallRoot 'cjx-sketchmind'))
if (-not (Test-Path -LiteralPath (Join-Path $Source 'SKILL.md'))) { throw 'SKILL.md not found.' }
if ($Source -ne $Target) {
    # Reject a nested copy into our own source; leave an existing target intact.
    if ($Target.StartsWith($Source + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'The install target cannot be nested inside the source skill.'
    }
    New-Item -ItemType Directory -Force -Path $Target | Out-Null
    $Files = @('SKILL.md', 'install.ps1', 'scripts/setup.ps1', 'scripts/excalidraw.mjs',
        'scripts/scene-style.mjs', 'scripts/flowchart-decisions.mjs', 'scripts/publish-outputs.mjs', 'scripts/architecture-icons.mjs',
        'scripts/architecture-icon-definitions.mjs', 'docs/images/scenario-task-card.png',
        'docs/images/role-map.png', 'docs/images/role-interaction.png')
    $Files += Get-ChildItem -LiteralPath (Join-Path $Source 'references') -File -Filter '*.md' |
        ForEach-Object { Join-Path 'references' $_.Name }
    $Files += Get-ChildItem -LiteralPath (Join-Path $Source 'templates') -File |
        Where-Object { $_.Extension -in @('.md', '.mmd', '.excalidraw') -or $_.Name -like '*.design.json' } |
        ForEach-Object { Join-Path 'templates' $_.Name }
    foreach ($Relative in $Files) {
        $Destination = Join-Path $Target $Relative
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Destination) | Out-Null
        Copy-Item -LiteralPath (Join-Path $Source $Relative) -Destination $Destination -Force
    }
}
if (-not $SkipSetup) { & (Join-Path $Target 'scripts\setup.ps1') }
Write-Host "cjx-sketchmind installed: $Target"
