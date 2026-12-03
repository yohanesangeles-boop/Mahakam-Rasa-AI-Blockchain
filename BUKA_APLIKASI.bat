@echo off
title Launcher Mahakam Rasa - Kelompok 7 POLNES
echo ========================================================
echo   Memulai Mahakam Rasa (Backend AI 6 Kelas + Web UI)
echo ========================================================
echo.

REM Bersihkan port 8000 dan 5173 jika masih terpakai proses lama
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8000,5173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"

echo [1/3] Menyalakan Server Backend AI (FastAPI + MobileNetV2)...
start "Backend AI - Mahakam Rasa" cmd /k "cd /d "%~dp003_Source\backend-ai" && "C:\Users\Acer Nitro GK\AppData\Local\Python\pythoncore-3.14-64\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000"

echo [2/3] Menyalakan Server Tampilan Web (Vite React)...
start "Frontend Web - Mahakam Rasa" cmd /k "cd /d "%~dp003_Source\frontend" && npm run dev"

echo [3/3] Menunggu model AI 6 kelas siap dimuat...
powershell -NoProfile -Command "for ($i=1; $i -le 15; $i++) { try { $r = Invoke-RestMethod 'http://localhost:8000/api/health' -TimeoutSec 2; if ($r.status -eq 'ok') { break } } catch {}; Start-Sleep -Seconds 1 }"

start "" "http://localhost:5173"
echo.
echo Aplikasi siap! Jangan tutup dua jendela hitam yang terbuka selama demo berlangsung.
timeout /t 4 >nul