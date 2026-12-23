# Changelog — MSA Tournament Portal

Semua perubahan penting pada proyek ini dicatat pada dokumen ini dan disinkronkan dengan `version.json`.

## [1.1.0] - 2026-12-23 — *Obsidian Broadcast UI*
### Diubah
- **Desain Modern & Padat**: Mengganti tema ungu/kuning/putih mencolok & sudut `clip-path` dengan palet dark obsidian-slate modern (`#080B11` / `#0F1520`), header & tab ringkas, Podium 1-baris kompak, serta container full-width `max-w-[1680px]` (grid 3–4 kolom).
- **Copywriting Profesional**: Menghapus seluruh label redundan `"Resmi"` / `"Official"` di beranda, bagan, podium, kartu roster, form pendaftaran, metadata HTML, dan panel panitia.
- **Keterbacaan Bagan**: Tim yang kalah tidak lagi dicoret (`line-through`) atau diredupkan berlebihan; pemenang ditandai chip skor & aksen amber bersih.

## [1.0.3] - 2026-12-23 — *Custom Dialogs & Dropdowns*
### Diubah
- **Bebas Popup Bawaan Browser**: Seluruh `window.confirm`, `window.alert`, dan `window.prompt` (termasuk pemilihan pemenang Walkover) diganti dengan modal custom `DialogProvider` bergaya MSA Broadcast.
- **Bebas Dropdown Bawaan OS**: Seluruh `<select>` diganti dengan komponen `CustomSelect` berbasis Portal (auto-flip posisi, navigasi keyboard, highlight aktif emas/magenta, dan pencarian otomatis untuk daftar panjang).

## [1.0.2] - 2026-12-23 — *Graceful Restart*
### Ditambahkan
- **Restart Server 1-Klik (`POST /api/admin/system/restart`)**: Tombol Restart Server di sidebar Admin (khusus Superadmin) dengan *graceful shutdown*, auto-reconnect halaman, dan dukungan penuh pada `START-PORTAL.bat` (loop exit code 42 di jendela terminal yang sama), PM2, Docker, maupun `node` mandiri.

## [1.0.1] - 2026-12-23 — *Semarak Broadcast UI*
### Diubah
- **Identitas Visual Khas MSA**: Mengganti tampilan dark slate standar dengan palet resmi grafis siaran MLBB Semarak Aliyah (Obsidian Plum, Royal Magenta `#6C0E67` / `#E5137E`, Emas Juara `#F7A600`, pita Putih Siaran `#FFFFFF` teks hijau `#0F5A02`, serta tipografi `Big Shoulders Display`).
- **Geometri Broadcast Esports**: Sudut potong diagonal (*chamfered*), strip garis miring emas di tepi atas, blok panggung Putih + Magenta pada beranda & control desk, serta garis pemisah Blue vs Magenta.
- **Kartu Roster 5v5 Bergaya Poster MSA**: Latar gradasi emas hangat di belakang foto pemain (selaras dengan overlay `/overlay/roster` di App 2 OBS).
- **Bagan Split Blue Wing vs Magenta Wing**: Konektor siku turnamen (*elbow connectors*) yang mengarahkan sisi Kiri (Blue) & sisi Kanan (Magenta) menuju Championship Stage Emas di tengah.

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
