@echo off
title KUTYOL 2.0
where node >nul 2>nul || (echo Please install Node.js LTS first: https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
call npm run dev
pause
