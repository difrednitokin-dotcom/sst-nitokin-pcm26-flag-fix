@echo off
cd /d "%~dp0"
if not exist "PCM26_NITOKIN_Russian_Flag_Fix_v1.0.4.exe" (
  echo EXE not found. Extract the complete archive.
  pause
  exit /b 1
)
start "" "%~dp0PCM26_NITOKIN_Russian_Flag_Fix_v1.0.4.exe"
