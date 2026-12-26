#===========================================================
             ##-- LAUNCH GEMINI EDGE (PS1) --##
#===========================================================

# Overview:
#-----------------------------------------------------------

  # Launches Microsoft Edge for long Gemini chats with an 8 GB V8 heap

  # Exposes window.gc() and disables background tab and timer throttling

  # Uses an isolated profile by default so Edge honors all launch flags


# Usage:
#-----------------------------------------------------------

  # Register the GeminiEdge and GE terminal commands once (works from any folder):
    # Adds/Removes GeminiEdge and GE to/from Profile.ps1:
      ##  .\Launch-GeminiEdge.ps1 -Install
      ##  .\Launch-GeminiEdge.ps1 -Uninstall

  # Default isolated profile (safe while your main Edge browser is open):
    # Run and sign in to Google once for new profile: %LocalAppData%\EdgeGeminiProfile
      ##  GeminiEdge
      ##  GE
      ##  .\Launch-GeminiEdge.ps1


# Default Flags & How To Edit:
#-----------------------------------------------------------

  # To change defaults, edit these variables under "Script Parameters" below:
    ##  $MaxOldSpaceMB = 8192
        # Sets V8 heap to 8 GB (8192 MB) to prevent lag/response crashes on long coding chats
        # Change to 12288 for 12 GB, or 0 to remove cap (not recommended)

    # Either $false (default - recommended) or $true for $UseDefaultProfile:
      ##  $UseDefaultProfile = $false
          # $false: Uses an isolated profile that works alongside an open Edge instance
          # $true:  Uses your main Edge profile (logins/sync)
                    # Fully close msedge.exe prior to running: Edge Menu -> Close Microsoft Edge


# Verify Flags & Pair With Gemini Purge-DOM Extension:
#-----------------------------------------------------------

  # First-time setup (Standalone MV3 Edge Extension - no Violentmonkey needed):
    # 1. Launch this script once to open %LocalAppData%\EdgeGeminiProfile
    # 2. Install "Gemini Purge-DOM" from Microsoft Edge Add-ons
    #    (Or load Extension\ unpacked via edge://extensions with Developer mode ON)

  # Confirm flags & Purge-DOM took effect (v2.2.0+):
    # Check the bottom-right HUD pill on Gemini for a green "GC: ON" badge
    # Fallback DevTools check: Ctrl+Shift+I -> Console -> typeof window.gc
    # Must return "function" (if "undefined" or "GC: OFF", Edge reused a process without --expose-gc)
    # Auto-purges local browser DOM at 10,000 nodes - Press F5 anytime to restore full chat history


# Script Parameters:
#-----------------------------------------------------------

# Accept optional switches for alias setup, profile isolation, running gate, and V8 heap limit in MB:
  param(
    [switch]$Install,
    [switch]$Uninstall,
    [switch]$UseDefaultProfile = $false,
    [switch]$SkipIfRunning,
    [int]$MaxOldSpaceMB = 8192
  )


# Terminal Alias Registration:
#-----------------------------------------------------------

# Register or remove the GeminiEdge and GE terminal aliases with explicit confirmation:
  if ($Install -or $Uninstall) {

    # Target CurrentUserAllHosts so GeminiEdge and GE work in Windows Terminal and VS Code:
      $ProfilePath = $PROFILE.CurrentUserAllHosts
      $Marker = "# Launch-GeminiEdge"
      $EscapedPath = $PSCommandPath -replace "'", "''"
      $AliasLines = @(
        "Set-Alias -Name GeminiEdge -Value '$EscapedPath' $Marker",
        "Set-Alias -Name GE -Value '$EscapedPath' $Marker"
      )

    # Check whether profile.ps1 is currently Authenticode-signed:
      $IsSigned = $false
      if (Test-Path -LiteralPath $ProfilePath) {

        # Inspect signature status so users know if re-signing is needed after edits:
          $Sig = Get-AuthenticodeSignature -LiteralPath $ProfilePath -ErrorAction SilentlyContinue
          if ($Sig -and $Sig.Status -ne "NotSigned") {
            $IsSigned = $true
          }
      }

    # Disclose the exact profile file and line changes before writing:
      Write-Host ""
      if ($Uninstall) {
        Write-Host "ACTION: Remove GeminiEdge and GE alias lines from PowerShell profile" -ForegroundColor Cyan
        Write-Host "  Profile File : $ProfilePath" -ForegroundColor White
        Write-Host "  Match Marker : $Marker" -ForegroundColor Gray
      } else {
        Write-Host "ACTION: Register GeminiEdge and GE aliases in PowerShell profile" -ForegroundColor Cyan
        Write-Host "  Profile File : $ProfilePath" -ForegroundColor White
        foreach ($Line in $AliasLines) {
          Write-Host "  Line Added   : $Line" -ForegroundColor Gray
        }
      }

    # Warn if profile.ps1 carries an Authenticode signature:
      if ($IsSigned) {
        Write-Host "  NOTE: This profile is Authenticode-signed. Editing it invalidates the signature until you re-sign it." -ForegroundColor Yellow
      }

    # Require explicit Y/N consent before modifying the profile:
      $Confirm = (Read-Host "`nProceed with updating your PowerShell profile? [Y/N]").Trim().ToUpper()
      if ($Confirm -ne "Y") {
        Write-Host "Cancelled. No changes were made to $ProfilePath." -ForegroundColor Yellow
        return
      }

    # Remove the alias entries and exit without launching Edge:
      if ($Uninstall) {

        # Strip all tagged alias lines from Profile.ps1 if it exists:
          if (Test-Path -LiteralPath $ProfilePath) {
            $Filtered = @(Get-Content -LiteralPath $ProfilePath -ErrorAction SilentlyContinue | Where-Object { $_ -notmatch [regex]::Escape($Marker) })
            if ($Filtered.Count -gt 0) {
              Set-Content -LiteralPath $ProfilePath -Value $Filtered -Encoding UTF8
            } else {
              Clear-Content -LiteralPath $ProfilePath
            }
          }

        # Remove the aliases from the active session (works in both PS 5.1 and 7+):
          Remove-Item -Path Alias:GeminiEdge, Alias:GE, Alias:EdgeGemini -ErrorAction SilentlyContinue
          Write-Host "Removed GeminiEdge and GE aliases from $ProfilePath." -ForegroundColor Green
          return
      }

    # Create the profile directory and file if they do not exist yet:
      if (-not (Test-Path -LiteralPath $ProfilePath)) {
        New-Item -ItemType File -Path $ProfilePath -Force | Out-Null
      }

    # Replace any prior Launch-GeminiEdge lines so re-running -Install updates cleanly:
      $Existing = @(Get-Content -LiteralPath $ProfilePath -ErrorAction SilentlyContinue | Where-Object { $_ -notmatch [regex]::Escape($Marker) })
      Set-Content -LiteralPath $ProfilePath -Value ($Existing + $AliasLines) -Encoding UTF8

    # Activate GeminiEdge and GE immediately in the current terminal session:
      Set-Alias -Name GeminiEdge -Value $PSCommandPath -Scope Global
      Set-Alias -Name GE -Value $PSCommandPath -Scope Global
      Write-Host "Registered GeminiEdge and GE -> $PSCommandPath" -ForegroundColor Green
      Write-Host "Saved to $ProfilePath (ready now and in future sessions)." -ForegroundColor Cyan
      return
  }


# Helper Functions (PS 5.1 & PS 7 Compatible):
#-----------------------------------------------------------

# Format a raw URL as a clickable OSC 8 hyperlink in modern terminals (plain text fallback in conhost):
  function Format-TerminalLink {

    # Accept the exact URL to display and link to:
      param(
        [Parameter(Mandatory = $true)]
        [string]$Url
      )

    # Use [char]27 so OSC 8 works identically in Windows PowerShell 5.1 and PowerShell 7:
      if ($env:WT_SESSION -or $env:TERM_PROGRAM) {
        $esc = [char]27
        $bel = [char]7
        return "$esc]8;;$Url$bel$Url$esc]8;;$bel (Ctrl+Click to open)"
      }
      return $Url
  }

# Locate msedge.exe across standard Windows install paths with PATH fallback:
  function Get-EdgeExecutablePath {

    # Check standard Microsoft Edge installation paths:
      $candidates = @(
        (Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe"),
        (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
        (Join-Path $env:LocalAppData "Microsoft\Edge\Application\msedge.exe")
      )
      foreach ($path in $candidates) {

        # Return the first verified msedge.exe path:
          if ($path -and (Test-Path -LiteralPath $path)) {
            return $path
          }
      }

    # Fall back to PATH lookup if installed in a custom directory:
      $cmd = Get-Command "msedge.exe" -ErrorAction SilentlyContinue
      if ($cmd) {
        return $cmd.Source
      }
      throw "Microsoft Edge (msedge.exe) could not be found on this computer."
  }


# Configuration & Pre-Launch Checks:
#-----------------------------------------------------------

# Set target URL, extension display name, and profile directories:
  $TargetUrl = "https://gemini.google.com/"
  $ExtensionName = "Gemini Purge-DOM"
  $EdgeExe = Get-EdgeExecutablePath
  if ($UseDefaultProfile) {
    $ProfileMode = "DefaultProfile"
    $TargetProfileDir = Join-Path $env:LOCALAPPDATA "Microsoft\Edge\User Data"
  } else {
    $ProfileMode = "EdgeGeminiProfile"
    $TargetProfileDir = Join-Path $env:LOCALAPPDATA "EdgeGeminiProfile"
  }

# Build V8 JavaScript engine flags (omit heap limit if $MaxOldSpaceMB is 0):
  $JsFlags = "--expose-gc"
  if ($MaxOldSpaceMB -gt 0) {

    # Prepend the custom V8 old-space heap limit in megabytes:
      $JsFlags = "--max-old-space-size=$MaxOldSpaceMB $JsFlags"
  }

# Build V8 heap, garbage collection, anti-throttling, and clean first-run flags:
  $EdgeArgs = @(
    "--js-flags=`"$JsFlags`"",
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--no-first-run",
    "--no-default-browser-check"
  )

# Ensure isolated profile exists and bind --user-data-dir when not using DefaultProfile:
  if (-not $UseDefaultProfile) {

    # Create the isolated profile folder on first run:
      if (-not (Test-Path -LiteralPath $TargetProfileDir)) {
        New-Item -ItemType Directory -Path $TargetProfileDir -Force | Out-Null
      }

    # Bind this Edge instance to the isolated profile directory:
      $EdgeArgs += "--user-data-dir=`"$TargetProfileDir`""
  }

# Check for running msedge.exe processes in the target profile lacking --expose-gc:
  $AllEdge = @(Get-CimInstance -ClassName Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue)
  if ($UseDefaultProfile) {
    $ProfileProcs = @($AllEdge | Where-Object { $_.CommandLine -notmatch "--user-data-dir=" })
  } else {
    $EscapedProfileDir = [regex]::Escape($TargetProfileDir)
    $ProfileProcs = @($AllEdge | Where-Object { $_.CommandLine -match $EscapedProfileDir })
  }
  if ($ProfileProcs.Count -gt 0) {

    # Exit cleanly when -SkipIfRunning is passed (e.g., delayed logon Scheduled Task):
      if ($SkipIfRunning) {
        exit 0
      }

    # Warn if the active profile instance was started without --expose-gc (e.g., taskbar pin):
      $HasGcFlag = @($ProfileProcs | Where-Object { $_.CommandLine -match "--expose-gc" }).Count -gt 0
      if (-not $HasGcFlag) {
        Write-Warning "Microsoft Edge is already running in '$ProfileMode' WITHOUT --expose-gc. Close that Edge window first so V8 heap & GC: ON flags take effect."
      }
  }

# Non-blocking check for standalone Gemini Purge-DOM extension (unpacked or store-installed):
  $PrefPaths = @(
    (Join-Path $TargetProfileDir "*\Preferences"),
    (Join-Path $TargetProfileDir "*\Secure Preferences")
  )
  $ExtFound = Select-String -Path $PrefPaths -SimpleMatch -Pattern "`"$ExtensionName`"" -Quiet -ErrorAction SilentlyContinue
  if (-not $ExtFound) {
    Write-Host "NOTE: '$ExtensionName' extension was not detected in '$ProfileMode'." -ForegroundColor Yellow
    Write-Host "      Install from Microsoft Edge Add-ons (or load Extension\ unpacked via edge://extensions)." -ForegroundColor Gray
  }

# Append the Gemini URL as the final argument:
  $EdgeArgs += $TargetUrl


# Launch Microsoft Edge:
#-----------------------------------------------------------

# Print a compact transparent readout of the exact launch configuration:
  $HeapLabel = if ($MaxOldSpaceMB -gt 0) { "$MaxOldSpaceMB MB" } else { "Uncapped (default)" }
  Write-Host "Launching Microsoft Edge for Google Gemini:" -ForegroundColor Cyan
  Write-Host "  URL      : $(Format-TerminalLink -Url $TargetUrl)" -ForegroundColor White
  Write-Host "  Profile  : $ProfileMode ($TargetProfileDir)" -ForegroundColor White
  Write-Host "  V8 Heap  : $HeapLabel | GC: --expose-gc" -ForegroundColor White
  Write-Host "  Flags    : --disable-renderer-backgrounding --disable-background-timer-throttling --disable-backgrounding-occluded-windows" -ForegroundColor Gray

# Start Microsoft Edge with the configured arguments:
  Start-Process -FilePath $EdgeExe -ArgumentList $EdgeArgs
