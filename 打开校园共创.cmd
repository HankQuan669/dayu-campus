@echo off
setlocal
pushd "%~dp0" || exit /b 1
where.exe gh.exe >nul 2>&1
if errorlevel 1 (
  echo GitHub CLI not found. Checking the main branch without signing in.
  node.exe source\mainline.cjs --sync
) else (
  node.exe source\mainline.cjs --login
)
set "result=%errorlevel%"
popd
if not "%result%"=="0" echo Check the messages above before continuing.
pause
exit /b %result%
