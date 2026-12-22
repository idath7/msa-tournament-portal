@echo off
title MSA Tournament Portal Server (PostgreSQL + LAN)
cd /d "%~dp0"

echo ================================================================
echo   MSA TOURNAMENT PORTAL — WINDOWS SERVER LAUNCHER
echo ================================================================

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js belum terinstal atau tidak ada di PATH!
  pause
  exit /b 1
)

if not exist ".env" (
  echo [INFO] File .env belum ada, menyalin dari .env.example...
  copy /Y ".env.example" ".env" >nul
  echo [PERINGATAN] Silakan cek kredensial PostgreSQL di .env jika koneksi gagal.
)

if not exist "server\node_modules" (
  echo [INFO] Menginstal dependensi server...
  call npm --prefix server install
  if errorlevel 1 (
    echo [ERROR] Gagal install dependensi server.
    pause
    exit /b 1
  )
)

if not exist "client\dist\index.html" (
  if not exist "client\node_modules" (
    echo [INFO] Menginstal dependensi frontend...
    call npm --prefix client install
  )
  echo [INFO] Membangun tampilan produksi React/Vite...
  call npm --prefix client run build
  if errorlevel 1 (
    echo [ERROR] Gagal build frontend.
    pause
    exit /b 1
  )
)

echo.
echo   Menjalankan server di port 4000...
echo   Tombol "Restart Server" di Panel Admin otomatis me-restart di jendela ini.
echo   Tekan Ctrl+C untuk menghentikan server dengan aman.
echo ================================================================

set MSA_SUPERVISED=1
start "" http://localhost:4000/admin

:run_loop
node server\src\index.js
if %errorlevel%==42 (
  echo.
  echo [RESTART] Memuat ulang MSA Tournament Portal...
  timeout /t 1 /nobreak >nul
  goto run_loop
)

pause
