# KasWarga Terbuka

[![KasWarga Terbuka CI](https://github.com/farrelalghani/KasWarga/actions/workflows/ci.yml/badge.svg)](https://github.com/farrelalghani/KasWarga/actions/workflows/ci.yml)

Aplikasi transparansi buku kas RT/RW gratis bebas iklan dengan stack **Vue 3 (Vite) + Node.js (Express/TypeScript) + API Terbuka BMKG** (cache 30 menit + atribusi `Sumber: BMKG`).

## Fitur Utama
- **Portal Publik Warga (Tanpa Login):** Tautan *read-only* (`/warga/rt05-margahayu`), saldo kas terkini, daftar mutasi + lihat foto struk, widget **cuaca & gempa lokal BMKG**, tombol bagikan ke grup WA (`wa.me`), dan cetak laporan PDF.
- **Dashboard Bendahara (JWT):** Catat pemasukan/pengeluaran, unggah foto bukti struk (validasi MIME JPEG/PNG/WebP, maks 1 MB), dan koreksi kesalahan via **jurnal pembalik immutable** tanpa *hard-delete*.
- **Akun Demo:** `bendahara@rt05.id` / `kaswarga123`.

## Menjalankan & Menguji Secara Lokal
```bash
# Backend (Node.js + Express + TypeScript)
cd backend
npm install
npm run typecheck
npm run build
npm test
npm start

# Frontend (Vue 3 + Vite + Tailwind CSS)
cd frontend
npm install
npm run typecheck
npm run build
npx playwright test
```

## Deployment Gratis (Rp 0/bulan)
- **Backend:** Render Free Docker (`render.yaml`, `rootDir: backend`).
- **Frontend:** Cloudflare Pages (`rootDir: frontend`, build `npm run build`, output `dist`, env `VITE_API_BASE_URL`).
- **Database Opsional:** Neon PostgreSQL (`backend/migrations/001_initial_schema.sql`).
