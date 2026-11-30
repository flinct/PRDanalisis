@echo off
title QA Browser - Quick Tunnel
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-qa-tunnel.ps1"
echo.
echo Tunnel dihentikan. URL terakhir sudah TIDAK berlaku.
pause
