---
description: Pedoman arsitektur, relasi lintas-proyek (App 1 <-> App 2 OBS), standar PostgreSQL lintas versi, keamanan, backup, dan verifikasi untuk MSA Tournament Portal.
---

# AGENTS.md — Pedoman Ekosistem MSA (`msa-tournament-portal` — App 1)

> **WAJIB DIBACA & DIPATUHI DI SETIAP SESI KERJA.**
> Proyek ini merupakan bagian dari ekosistem terintegrasi 2 aplikasi yang **saling berelasi erat**. Setiap pembaruan fitur, perubahan skema database, optimasi, atau perbaikan bug di repositori ini **WAJIB** mempertimbangkan dampaknya terhadap aplikasi pasangan (**App 2: `overlay-obs`**).

---

## 1. Peta Ekosistem & Relasi Proyek

| Komponen | App 1 — Portal Turnamen (Repo Ini) | App 2 — OBS Live Control (Repo Pasangan) |
| :--- | :--- | :--- |
| **Lokasi Lokal** | `d:\App\msa-tournament-portal` | `d:\App\overlay-obs` |
| **Repo GitHub** | `https://github.com/idath7/msa-tournament-portal.git` | `https://github.com/idath7/msa-control-live.git` |
| **Peran Utama** | **Single Source of Truth**: DB resmi turnamen, sekolah/tim multi-skuad, roster resmi 5v5 + cadangan, 3 format bagan, klasemen, podium 1–4, halaman publik realtime (SSE), backup & Google Drive | **Studio Siaran Langsung OBS LAN Multi-PC**: kontrol scoreboard live, overlay 1920×1080 (In-Game, Waiting, Roster 5v5, Winner, Lower Third, Master), template custom PNG/SVG/PSD/AI |
| **Stack & Port** | Node.js + Express + React/Vite + PostgreSQL (`PORT=4000`) | Zero-dependency Node.js + Vanilla HTML/CSS/JS + Atomic JSON (`PORT=3456`) |
| **Deployment** | Self-hosted Server (PM2 / Docker) + Cloudflare Tunnel / IP Publik | Multi-PC Jaringan Lokal (LAN/WiFi Studio) |

### Aturan Wajib Relasi Lintas Proyek
1. Sebelum mengubah struktur `tournaments`, `teams`, `players`, `matches`, format URL media `/uploads/...`, atau endpoint `/api/obs/...`, **selalu periksa dampaknya** pada `d:\App\overlay-obs` (`server.js`, `src/defaultData.js`, `public/js/admin.js`, `public/overlay-roster.html`, dan `scripts/verify.js`).
2. Jika perubahan memengaruhi kontrak integrasi, **sesuaikan dan uji kedua repositori secara bersamaan** agar tidak pernah terjadi ketidakcocokan (*breaking change*) antara Portal dan OBS.

---

## 2. Kontrak Integrasi 2 Arah (App 1 ↔ App 2 OBS)

Kontrak di `server/src/routes/obs.routes.js` bersifat **stabil & backwards-compatible**. Penambahan field baru harus selalu *additive* (opsional dengan nilai default aman) dan tidak boleh mengganti nama atau menghapus field kunci berikut tanpa memperbarui App 2:

### A. Pull Data: `GET /api/obs/tournaments/:slug/export`
- **Auth**: Header `X-OBS-API-Key` (unik per turnamen, dibandingkan dengan `crypto.timingSafeEqual`).
- **Payload Wajib**:
  - `tournament`: `{ id, slug, name, subtitle, format, logoUrl }`
  - `teams[]`: `{ externalId, name, shortName, institution, squadLabel, logoUrl (absolute URL), color, roster }`
    - `roster` **wajib selalu dinormalisasi tepat 5 slot starter** (`[{ name, role, photoUrl (absolute URL) }, ...]`) untuk kompatibilitas langsung dengan Overlay 5v5 Roster VS di App 2.
  - `matches[]`: hanya match non-BYE yang kedua timnya sudah terisi:
    `{ externalId, matchCode, stageType, teamAExternalId, teamBExternalId, scoreA, scoreB, bestOf, stage, day, scheduledTime, status ('upcoming'|'live'|'finished'), winnerExternalId, notes }`
  - `podium`: `{ first, second, third, fourth, thirdJoint }`

### B. Push Skor: `POST /api/obs/matches/:matchId/result`
- **Auth**: Header `X-OBS-API-Key`.
- **Body**: `{ scoreA, scoreB, status ('live'|'finished'|'walkover'), winnerExternalId, mvpName, mvpHero }`.
- **Perilaku Wajib**:
  - Jalankan via `updateMatchResult()` dalam transaksi PostgreSQL (`FOR UPDATE`) agar aman bila Admin Portal & Operator OBS mengupdate bersamaan.
  - Bila `status` = `'finished'`/`'walkover'`, otomatis majukan pemenang & tim kalah (termasuk Perebutan Juara 3 & 4 / Lower Bracket / Grand Final Reset), catat `audit_logs` dengan `actor = 'obs-sync'`, dan kirim broadcast SSE ke semua browser peserta.

---

## 3. Standar Database PostgreSQL & Backup

1. **Kompatibilitas Lintas Versi PostgreSQL (PG 10 sampai PG 19+)**:
   - **DILARANG** bergantung pada `CREATE EXTENSION pgcrypto` / `uuid-ossp` / hak `SUPERUSER` maupun `DEFAULT gen_random_uuid()` di SQL. UUID selalu dibangkitkan di Node.js (`crypto.randomUUID()`).
   - **DILARANG** memakai sintaks SQL khusus PG versi baru (mis. `NULLS NOT DISTINCT`, `MERGE`, `GENERATED ALWAYS AS ... STORED`). Gunakan DDL/DML standar PG 10+.
   - Setiap perubahan skema wajib dibuat sebagai file migrasi baru berurutan (`server/migrations/002_...sql`, dst.), idempoten, dan berjalan di bawah `pg_advisory_lock` pada `server/src/db/migrate.js`.
2. **Integritas & Performa Query**:
   - 100% query wajib *parameterized* (`$1, $2, ...`) — dilarang keras menyisipkan variabel langsung ke string SQL.
   - Operasi multi-baris (generate bagan, update skor + auto-advance, undo match, duplicate squad, simpan roster, restore backup) wajib berjalan dalam `withTransaction()`.
   - Sediakan index yang tepat untuk query daftar tim, roster, jadwal, dan filter bagan.
3. **Sinkronisasi Sistem Backup & Google Drive (`server/src/services/backupService.js`)**:
   - **Setiap penambahan tabel baru di PostgreSQL wajib ikut didaftarkan** ke daftar `BACKUP_TABLES` dan urutan delete/insert (memperhatikan urutan FK) di `restoreBackupFromBuffer()` agar backup `.zip` portabel & upload Google Drive (OAuth2 + Service Account) selalu 100% konsisten dan bisa direstore lintas versi PostgreSQL.

---

## 4. Standar Keamanan & Privasi

1. **Privasi Peserta (Wajib)**:
   - Field privat (`captain_contact` / No. WA pembina, `full_name` siswa, `game_id`, `game_server`, `obs_api_key`, `password_hash`, kredensial Google Drive, serta tim berstatus `pending`/`disqualified`) **TIDAK BOLEH** muncul di `/api/public/...` maupun `/api/obs/...`.
2. **Autentikasi & Enkripsi**:
   - Password wajib di-hash `scrypt` (`server/src/services/password.js`) dengan `crypto.timingSafeEqual`.
   - Rahasia Google Drive (OAuth Client Secret, Refresh Token, Service Account JSON) wajib disimpan terenkripsi AES-256-GCM (`server/src/services/cryptoSecret.js`) di `app_settings` dan selalu di-mask saat dikembalikan ke UI.
   - Jangan pernah commit `.env`, `storage/`, atau kredensial ke Git.
3. **Upload, Validasi & CORS**:
   - Validasi payload input dengan `zod`; batasi MIME & ukuran file upload; cegah *path traversal* saat serve/extract zip.
   - Pertahankan `crossOriginResourcePolicy: { policy: 'cross-origin' }` di `helmet` agar Overlay OBS LAN (App 2) selalu bisa memuat gambar `/uploads/logos/...` dan `/uploads/players/...` dari Portal.

---

## 5. Standar Domain Turnamen, Ketangguhan & Infrastruktur

1. **Fitur Inti yang Harus Dijaga**:
   - 3 format bagan otomatis: **Single Elimination (+ opsi Juara 3 & 4)**, **Double Elimination (+ opsi Grand Final Reset)**, dan **Fase Grup (Round-Robin + Klasemen H2H) → Playoff**.
   - 2 mode tampilan bagan: **Standar (Kiri → Kanan)** dan **Split Kanan–Kiri (Simetris dengan Final & Juara 3/4 di tengah)** + **Podium Juara 1–4**.
   - **Multi-Tim per Sekolah** (`institution` + `squad_label`: Tim A, Tim B, dst.) lengkap dengan tombol duplikat skuad dan proteksi **Anti-Same-School** di babak awal / pemisahan grup.
   - **Form Pendaftaran Mandiri** (`/t/:slug/register`) bersifat **opsional** (`registration_open` default `false`).
2. **Cloudflare Tunnel, Reverse Proxy & Single-Port Production**:
   - Pertahankan `app.set('trust proxy', config.trustProxy)` dan sajikan `client/dist` dari Express pada 1 port tunggal (`PORT=4000`).
   - Endpoint SSE (`/stream`) wajib mempertahankan header `X-Accel-Buffering: no`, `Cache-Control: no-cache, no-transform`, heartbeat 15 detik, dan dikecualikan dari `compression()`.
3. **Versi, Changelog & Roadmap**:
   - Setiap penambahan fitur atau perbaikan signifikan wajib memperbarui `version.json`, `CHANGELOG.md`, `ROADMAP.md` (dan `package.json` bila versi semver berubah) agar halaman `/changelog` & `/admin/about` selalu akurat.

---

## 6. Checklist Verifikasi Wajib Sebelum Selesai / Push

Sebelum menyelesaikan perubahan atau melakukan commit/push:
1. `npm test` — seluruh unit test `bracketEngine.test.js` & `standings.test.js` lulus 100%.
2. `npm run db:migrate` — migrasi bersih pada PostgreSQL.
3. `npm run build` — build produksi React/Vite (`client/dist`) lulus tanpa error.
4. `npm run test:integration` — seluruh tahap E2E PostgreSQL + privasi publik + OBS Export/Push + Backup `.zip` lulus 100%.
5. Jika perubahan menyentuh API OBS atau struktur tim/roster/match, jalankan juga verifikasi di **App 2 (`d:\App\overlay-obs`)** (`npm test`) dan uji sinkronisasi lintas-aplikasi.
