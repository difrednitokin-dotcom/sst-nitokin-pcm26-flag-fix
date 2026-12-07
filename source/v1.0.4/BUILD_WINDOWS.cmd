@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0BUILD_WINDOWS.ps1"
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Build did not complete. See the message above.
pause
exit /b %RESULT%
