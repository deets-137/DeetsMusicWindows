# Media session cover probe: can ANOTHER program read DeetsMusic's cover from the Windows media session?
# The Car Thing suggestion (2026-11-29): DeskThing shows the title and the controls work, but no cover.
# smtc.rs sets the thumbnail as a link (RandomAccessStreamReference.CreateFromUri). This script
# reads it the way an outside reader (DeskThing, a widget) does: open the thumbnail, count the bytes.
# No change to anything.
#
# Run it in Windows PowerShell 5.1 (`powershell`), NOT PowerShell 7 (`pwsh`), in YOUR terminal
# (not a Claude shell: the Claude package can see a different set of sessions).
#
# Before you run it: play a song in DeetsMusic (the live app or a dev app). Optional: play
# something in another app (Spotify, a browser) too, as a control: its cover should read.
#
#   powershell -File docs/ops/checks/smtc-thumb.ps1
#
# Paste the block after "=== RESULTS ===" back into the session.
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -ge 6) {
  Write-Host 'Run this in Windows PowerShell 5.1: powershell -File docs/ops/checks/smtc-thumb.ps1' -ForegroundColor Red
  exit 1
}

# --- WinRT from PowerShell 5.1 (the same method as spotify-probe.ps1) ---
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
# Wait at most $ms; return the result, or throw with the call's own error or "no answer".
function Await($op, [Type]$type, [int]$ms = 15000) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  try { $done = $task.Wait($ms) } catch {
    $e = $_.Exception
    while ($e.InnerException) { $e = $e.InnerException }   # the WinRT call's own error
    throw $e
  }
  if (-not $done) { throw "no answer in $([int]($ms / 1000)) s" }
  $task.Result
}
$Mgr = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
$Props = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
$Stream = [Windows.Storage.Streams.IRandomAccessStreamWithContentType]

$mgr = Await ($Mgr::RequestAsync()) $Mgr
$sessions = @($mgr.GetSessions())
if ($sessions.Count -eq 0) { Write-Host 'No media sessions. Play a song in DeetsMusic first.' -ForegroundColor Red; exit 1 }

$lines = @()
foreach ($s in $sessions) {
  $app = $s.SourceAppUserModelId
  $line = "app=$app"
  try {
    $p = Await ($s.TryGetMediaPropertiesAsync()) $Props
    $line += " | title='$($p.Title)' artist='$($p.Artist)'"
    if ($null -eq $p.Thumbnail) {
      $line += ' | thumbnail: NONE (the app set no cover)'
    } else {
      $t0 = Get-Date
      try {
        $st = Await ($p.Thumbnail.OpenReadAsync()) $Stream
        # PowerShell 5.1 gets a bare COM object here and cannot read its bytes; that it opened is the answer.
        $ms = [int]((Get-Date) - $t0).TotalMilliseconds
        $line += if ($null -ne $st) { " | thumbnail: OPENED in $ms ms" } else { " | thumbnail: open gave nothing after $ms ms" }
      } catch {
        $ms = [int]((Get-Date) - $t0).TotalMilliseconds
        $msg = "$($_.Exception.Message)".Trim() -replace '\s+', ' '
        $hr = if ($_.Exception.HResult) { ' (0x{0:X8})' -f $_.Exception.HResult } else { '' }
        $line += " | thumbnail: FAILED after $ms ms: $msg$hr"
      }
    }
  } catch {
    $line += " | properties FAILED: $("$($_.Exception.Message)".Trim())"
  }
  Write-Host "  $line" -ForegroundColor Cyan
  $lines += $line
}

Write-Host ''
Write-Host '=== RESULTS ==='
Write-Host "smtc-thumb $(Get-Date -Format s)  Windows $([Environment]::OSVersion.Version)"
$lines | ForEach-Object { Write-Host $_ }
