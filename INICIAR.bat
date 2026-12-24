@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 24 ou superior antes de iniciar.
  pause
  exit /b 1
)
echo Site publico: http://localhost:3000
echo Area dos noivos: http://localhost:3000/admin
echo Guarde a senha inicial do painel exibida na primeira execucao.
node server.js
pause
