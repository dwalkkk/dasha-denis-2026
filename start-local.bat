@echo off
setlocal
cd /d "%~dp0"
set "LAUNCHER=%CD%\tools\target\release\md-game.exe"
rem Windows locks a running exe. The launcher checks the requested port and game root itself.
call :running
if not errorlevel 1 goto launch
set "CARGO=cargo.exe"
where cargo.exe >nul 2>nul
if errorlevel 1 (
  set "CARGO=%USERPROFILE%\.cargo\bin\cargo.exe"
  if not exist "%USERPROFILE%\.cargo\bin\cargo.exe" (
    echo Rust not found. Install Rust from https://rustup.rs/ and reopen this file.
    pause
    exit /b 1
  )
)
"%CARGO%" build --manifest-path tools\Cargo.toml --target-dir tools\target --release --locked --offline --bin md-game
if errorlevel 1 (
  rem Another double-click may have started it while Cargo waited for the build lock.
  call :running
  if not errorlevel 1 goto launch
  echo Could not build the local game launcher. See the Cargo error above.
  pause
  exit /b 1
)
:launch
"%LAUNCHER%" %*
if errorlevel 1 (
  pause
  exit /b 1
)
exit /b 0

:running
if not exist "%LAUNCHER%" exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "if ((Get-Process -Name md-game -ErrorAction SilentlyContinue).Path -contains $env:LAUNCHER) { exit 0 }; exit 1"
exit /b %errorlevel%
