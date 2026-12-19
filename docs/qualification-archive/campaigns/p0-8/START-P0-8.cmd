@echo off
setlocal
title Zedu P0.8 Owner Capture Workflow
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js is required but was not found on this computer.
  echo Install Node.js LTS from https://nodejs.org/ and double-click this file again.
  echo.
  pause
  exit /b 1
)
echo Starting the local P0.8 owner workflow...
echo A browser window will open. Keep this window open while you work.
echo Close this window to stop the workflow.
node owner-server.mjs
if errorlevel 1 (
  echo.
  echo The workflow stopped with an error. Read the message above.
  pause
)
