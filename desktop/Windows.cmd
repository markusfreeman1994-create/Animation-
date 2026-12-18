@echo off
setlocal
set "page=%~dp0FPS-Animation-Studio.html"
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="file:///%page:\=/%"
) else (
  start "" "%page%"
)
