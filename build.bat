@echo off
setlocal
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\sync-knowledge-map.ps1"
if errorlevel 1 (
  echo Knowledge map synchronization failed.
  exit /b 1
)

call bundle exec jekyll build %*
exit /b %errorlevel%
