# Changelog — MSA Tournament Portal

Semua perubahan penting pada proyek ini dicatat pada dokumen ini dan disinkronkan dengan `version.json`.

## [1.0.0] - 2026-12-23 — *Semarak Core*
### Ditambahkan
- **Engine Bagan 3 Format**:
  - Single Elimination dengan opsi **Perebutan Juara 3 & Peringkat 4** + Podium Juara 1–4.
  - Double Elimination (Upper Bracket, Lower Bracket, Grand Final, dan opsi Grand Final Reset).
  - Fase Grup (Round-Robin otomatis, klasemen realtime dengan tie-breaker Poin → H2H → Selisih Game → Game Menang) + promosi otomatis ke Playoff.
  - Mode layout bagan **Standar (Kiri → Kanan)** dan **Split Kanan–Kiri (Simetris dengan Final & Juara 3/4 di tengah)**.
- **Dukungan Multi-Tim Sekolah**: Pemisahan kolom sekolah (`institution`) & label skuad (`Tim A`, `Tim B`, dst.), tombol cepat Duplikat Sekolah, serta proteksi *anti-same-school* agar tim satu sekolah dipisah sisi bagan / grup berbeda di babak awal.
- **Manajemen Tim & Roster Resmi**: Data lengkap pemain (IGN, Nama Asli, MLBB ID/Server, Role, 5 Starter + Cadangan/Coach, foto terkompresi) serta bulk import CSV/Excel.
- **Pendaftaran Mandiri Opsional**: Form `/t/:slug/register` dengan saklar on/off per turnamen dan verifikasi Admin.
- **Realtime Publik via SSE**: Update skor, bagan, dan klasemen instan di HP peserta tanpa refresh, siap di belakang Cloudflare Tunnel.
- **PostgreSQL Multi-Versi**: Migrasi SQL standar yang kompatibel dengan PostgreSQL 10 hingga 19+ tanpa ketergantungan ekstensi `pgcrypto`.
- **Sistem Backup & Google Drive**: Snapshot portabel `.zip` (JSON DB + file upload + SHA-256), jadwal auto-backup, restore aman, serta integrasi Google Drive (OAuth2 & Service Account).
- **OBS Sync API**: Integrasi 2 arah siap pakai dengan App 2 (`msa-control-live` / `overlay-obs`).
- **Deploy Siap Pakai**: Multi-stage `Dockerfile`, `docker-compose.yml`, dan `ecosystem.config.cjs` (PM2).
