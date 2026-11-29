@echo off
title ChatIO - Real-Time Chat Application
echo.
echo  ============================================
echo   ChatIO - Real-Time Chat Application
echo   MERN Stack + Socket.IO
echo  ============================================
echo.
echo  Starting development servers...
echo  - Backend API + Socket.IO: http://localhost:5000
echo  - Frontend React App:      http://localhost:5173
echo.
echo  Demo login accounts:
echo    alice@chatio.com  / password123
echo    bob@chatio.com    / password123
echo.
echo  Press Ctrl+C to stop all servers.
echo.

cd /d "%~dp0"
call npm run dev
pause

