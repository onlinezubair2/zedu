@echo off
setlocal
title Zedu P0.8 Stage 1 - Bubble-only test
cd /d "%~dp0stage-1-bubble-only"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js is required but was not found on this computer.
  echo Install Node.js LTS from https://nodejs.org/ and double-click this file again.
  echo.
  pause
  exit /b 1
)
echo Starting the local P0.8 Stage 1 workflow...
echo A browser window will open. Keep this window open while you work.
echo Close this window to stop the workflow.
node owner-server.mjs
if errorlevel 1 (
  echo.
  echo The workflow stopped with an error. Read the message above.
  pause
)
