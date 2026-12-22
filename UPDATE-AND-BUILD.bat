@echo off
title Update & Build MSA Tournament Portal
cd /d "%~dp0"

echo ================================================================
echo   UPDATE & BUILD MSA TOURNAMENT PORTAL
echo ================================================================

echo [1/4] Menarik update terbaru dari GitHub...
git pull origin main
if errorlevel 1 (
  echo [WARN] git pull gagal atau belum ada koneksi internet. Melanjutkan build lokal...
)

echo [2/4] Sinkronisasi dependensi server & client...
call npm --prefix server install
call npm --prefix client install

echo [3/4] Menjalankan migrasi database PostgreSQL...
call npm run db:migrate
if errorlevel 1 (
  echo [ERROR] Migrasi PostgreSQL gagal. Pastikan layanan PostgreSQL sedang berjalan dan .env sudah benar.
  pause
  exit /b 1
)

echo [4/4] Build produksi React/Vite...
call npm --prefix client run build
if errorlevel 1 (
  echo [ERROR] Build frontend gagal.
  pause
  exit /b 1
)

echo.
echo ================================================================
echo   UPDATE SELESAI! Jalankan START-PORTAL.bat untuk menyalakan server.
echo ================================================================
pause
