# Runs on a fresh Windows runner with no previous Eddy installation or profile.
param([Parameter(Mandatory)][string]$InstallerDirectory, [switch]$Preview)
$ErrorActionPreference = 'Stop'

$pattern = if ($Preview) { 'Eddy-Preview-Setup-*.exe' } else { 'Eddy-Setup-*.exe' }
$installers = @(Get-ChildItem -LiteralPath $InstallerDirectory -Filter $pattern -File)
if ($installers.Count -ne 1) { throw "Expected one installer matching $pattern." }
$program = Join-Path $env:LOCALAPPDATA 'Programs/eddy/Eddy.exe'
$data = Join-Path $env:LOCALAPPDATA 'Eddy/data'
if ((Test-Path -LiteralPath $program) -or (Test-Path -LiteralPath $data)) {
    throw 'This check needs a fresh Windows account.'
}

$installer = Start-Process -FilePath $installers[0].FullName -ArgumentList '/S' -WindowStyle Hidden -PassThru
if (-not $installer.WaitForExit(180000)) { throw 'The installer timed out.' }
if ($installer.ExitCode -ne 0) { throw "The installer exited with code $($installer.ExitCode)." }
if (-not (Test-Path -LiteralPath $program -PathType Leaf)) { throw 'The installer did not create Eddy.exe.' }

# The installed app sets this title only after its services start and the profile page loads.
$pickerTitle = if ($Preview) { 'Choose a profile | Eddy (preview)' } else { 'Choose a profile | Eddy' }
$app = Start-Process -FilePath $program -PassThru
try {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    do {
        $app.Refresh()
        if ($app.HasExited) { throw "Eddy exited during start-up with code $($app.ExitCode)." }
        if ($app.MainWindowHandle -ne 0 -and $app.MainWindowTitle -eq $pickerTitle) { break }
        if ($timer.Elapsed.TotalMinutes -ge 6) { throw "Profile picker timed out. Last window title was '$($app.MainWindowTitle)'." }
        Start-Sleep -Seconds 1
    } while ($true)
    Write-Output "Opened '$($app.MainWindowTitle)' from $program"
    if (-not $app.CloseMainWindow() -or -not $app.WaitForExit(60000)) { throw 'Eddy did not close cleanly.' }
    if ($app.ExitCode -ne 0) { throw "Eddy exited with code $($app.ExitCode)." }
    if (Test-Path -LiteralPath (Join-Path $data 'postgres/postmaster.pid')) { throw 'The database is still running.' }
} finally {
    if (-not $app.HasExited) { $app.Kill() }
}
