# MSA Tournament Portal (`v1.0.0`)

Portal Manajemen Turnamen Esports & Bagan Resmi berbasis **PostgreSQL + Node.js/Express + React/Vite**, dirancang khusus untuk infrastruktur *self-hosted* (PM2 / Docker / Cloudflare Tunnel / IP Publik) serta terintegrasi 2 arah dengan **App 2 (`overlay-obs` / `msa-control-live`)**.

## Fitur Utama
- **3 Format Bagan Otomatis**:
  - **Single Elimination** + opsi **Perebutan Juara 3 & Peringkat 4** (Podium 1–4).
  - **Double Elimination** (Upper Bracket, Lower Bracket, Grand Final, + opsi Grand Final Reset).
  - **Fase Grup + Playoff** (Round-Robin otomatis, Klasemen realtime dengan tie-breaker Poin → H2H → Selisih Game → Game Menang, lalu promosi otomatis ke Playoff).
- **2 Mode Tampilan Bagan**: **Standar (Kiri → Kanan)** dan **Split Kanan–Kiri (Simetris dengan Final & Juara 3/4 di tengah)**.
- **Dukungan Multi-Tim per Sekolah**: Kelola `SMPN 1 PUGER (A)`, `SMPN 1 PUGER (B)`, dst. dengan tombol cepat **+ Tim B/C** dan proteksi **Anti-Same-School** agar tim satu sekolah otomatis dipisah sisi bagan atau grup berbeda di babak awal.
- **Roster Resmi 5v5 + Cadangan**: Data pemain (IGN, Nama Asli, MLBB ID/Server, Role, Foto) + Form Pendaftaran Mandiri opsional (`/t/:slug/register`) dengan saklar on/off per turnamen.
- **Realtime Publik via SSE**: Halaman peserta `/t/:slug` langsung memperbarui bagan & skor tanpa refresh (optimal di belakang Cloudflare Tunnel).
- **Kompatibel Lintas Versi PostgreSQL (PG 10–19+)**: Migrasi SQL standar tanpa ketergantungan ekstensi `pgcrypto` atau hak superuser.
- **Sistem Backup Portabel & Google Drive**: Backup `.zip` (seluruh tabel PostgreSQL + folder media upload + SHA-256), auto-backup terjadwal, restore aman, serta unggah otomatis ke **Google Drive** (mendukung OAuth2 untuk akun pribadi dan Service Account untuk Shared Drive).
- **Versi, Changelog & Roadmap**: Terpantau langsung di `/changelog` maupun menu **Versi & Roadmap** di Admin Dashboard.

---

## Instalasi & Menjalankan Lokal / Server (PM2)

1. **Siapkan database PostgreSQL**:
   ```sql
   CREATE DATABASE msa_tournament_portal WITH TEMPLATE template0 ENCODING 'UTF8';
   ```
2. **Salin dan sesuaikan `.env`**:
   ```bash
   cp .env.example .env
   ```
   Isi `DATABASE_URL`, `JWT_SECRET`, `PUBLIC_BASE_URL`, dan kredensial akun superadmin awal (`ADMIN_EMAIL` / `ADMIN_PASSWORD`).
3. **Install dependensi, migrasi database, dan build frontend**:
   ```bash
   npm run install:all
   npm run db:migrate
   npm run build
   ```
4. **Jalankan produksi** (single-port di `PORT=4000`):
   ```bash
   # Langsung:
   npm start

   # Atau menggunakan PM2:
   pm2 start ecosystem.config.cjs
   pm2 save
   ```

---

## Menjalankan via Docker

```bash
cp .env.example .env
# Edit DATABASE_URL di .env agar mengarah ke server PostgreSQL Anda
# (gunakan host.docker.internal jika PostgreSQL berjalan di host yang sama)
docker compose up -d --build
```
*(Opsional: gunakan `docker compose --profile local-db up -d --build` jika ingin menjalankan PostgreSQL juga di dalam container Docker.)*

---

## Publikasi dengan Cloudflare Tunnel

Cukup arahkan 1 *Public Hostname* Cloudflare Tunnel (misalnya `turnamen.domainanda.com`) ke:
```text
http://127.0.0.1:4000
```
Pastikan `TRUST_PROXY=1` dan `PUBLIC_BASE_URL=https://turnamen.domainanda.com` di `.env`. Koneksi SSE (`/api/public/tournaments/:slug/stream`) otomatis menyertakan header anti-buffering dan heartbeat 15 detik.

---

## Integrasi dengan App 2 (OBS Control)

1. Buka Admin Dashboard Portal (`/admin`) → pilih turnamen → tab **Pengaturan & OBS Sync**.
2. Salin **Portal Base URL**, **Slug Turnamen**, dan **OBS API Key**.
3. Tempel ke panel **Portal Sync** di aplikasi OBS Control (`msa-control-live`) untuk:
   - **Tarik Data (Pull)**: sinkronisasi tim, logo, roster 5v5 + foto pemain, dan jadwal pertandingan.
   - **Kirim Skor (Push)**: kirim skor live/final dari OBS balik ke Portal agar bagan publik otomatis ter-update & memajukan pemenang.
