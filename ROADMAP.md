# Roadmap — MSA Tournament Portal

Rencana pengembangan fitur jangka pendek dan menengah untuk ekosistem turnamen esports MSA.

## v1.0 — Fondasi Portal Turnamen & Integrasi OBS *(Selesai)*
- [x] Database PostgreSQL multi-versi (`tournaments`, `teams`, `players`, `matches`, `users`, `backup_logs`, `app_settings`, `audit_logs`).
- [x] Engine bagan 3 format: Single Elimination (+ Juara 3/4), Double Elimination, dan Fase Grup + Playoff.
- [x] Layout bagan Standar & Split Kanan–Kiri (Simetris) + Podium Juara 1–4.
- [x] Dukungan multi-tim per sekolah (Tim A, Tim B, dst.) dengan anti-same-school seeding.
- [x] Pendaftaran mandiri peserta opsional + verifikasi Admin.
- [x] Halaman publik shareable realtime (SSE) mobile-friendly.
- [x] Sistem backup portabel lokal (`.zip`) + integrasi Google Drive (OAuth2 & Service Account).
- [x] Konektor sinkronisasi 2 arah antara Portal (App 1) dan OBS Control (App 2).
- [x] Halaman Versi, Changelog, dan Roadmap terintegrasi di aplikasi.

## v1.1 — Publikasi Media & Sertifikat *(Direncanakan)*
- [ ] Export bagan & klasemen resolusi tinggi (PNG/PDF) untuk unggahan Instagram/WhatsApp.
- [ ] Generator e-sertifikat otomatis untuk Juara 1, 2, 3, 4 & MVP berdasarkan data roster resmi.
- [ ] Tema warna kustom per turnamen di halaman publik.

## v1.2 — Operasional Venue & Statistik Pemain *(Direncanakan)*
- [ ] Check-in peserta berbasis QR Code saat hari pertandingan.
- [ ] Pencatatan statistik per-game (Hero Pick, KDA, MVP) & leaderboard MVP turnamen.
- [ ] Multi-stage/multi-room caster assignment.

## v1.3 — Automasi Komunikasi *(Direncanakan)*
- [ ] Webhook / integrasi WhatsApp Gateway untuk pengingat jadwal otomatis ke kapten/pembina sekolah.
- [ ] Sinkronisasi arsip hasil antar-musim (Hall of Fame Sekolah).
