# Nexora Telegram Web — Premium Cosmic Edition

Starter Telegram **user client** berbasis browser: Vite + React + TypeScript + `@mtcute/web` (MTProto). UI responsif bertema cosmic, login phone/code/2FA, penyimpanan sesi IndexedDB melalui library, dan deployment static ke Vercel.

> Nexora adalah klien pihak ketiga, bukan produk resmi/afiliasi Telegram. Jangan gunakan untuk spam atau aktivitas yang melanggar ketentuan Telegram.

## Penting tentang status proyek

Paket ini sudah berisi fondasi autentikasi MTProto browser dan antarmuka premium. **Daftar chat dan pesan saat ini masih data preview/demo**; sinkronisasi dialog, riwayat pesan, media, update realtime, QR login, dan pengiriman pesan belum dihubungkan ke UI. Jangan menganggap pesan preview terkirim ke Telegram.

## 1. Persiapan

1. Buat aplikasi Telegram di https://my.telegram.org/apps.
2. Salin `api_id` dan `api_hash` milikmu.
3. Salin `.env.example` menjadi `.env`, lalu isi:
   - `VITE_TELEGRAM_API_ID`
   - `VITE_TELEGRAM_API_HASH`
4. Jangan commit file `.env` ke GitHub.

Catatan: pada aplikasi browser, API ID/hash pada akhirnya dapat terlihat oleh pengguna karena kode berjalan di perangkat mereka. Ini bukan tempat untuk menyimpan token bot, password, atau session string.

## 2. Jalankan lokal

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite.

Build:
```bash
npm run build
npm run preview
```

## 3. Deploy ke Vercel

1. Upload seluruh folder proyek ke repository GitHub.
2. Import repository tersebut di Vercel.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Tambahkan environment variables `VITE_TELEGRAM_API_ID` dan `VITE_TELEGRAM_API_HASH` di Project Settings → Environment Variables.
7. Deploy ulang setelah menambahkan environment variables.

## 4. Keamanan

- Login berlangsung langsung di browser melalui MTProto.
- `@mtcute/web` menggunakan IndexedDB sebagai storage sesi lokal. Jangan menambahkan kode yang mengirim session/auth key ke server.
- Jangan meminta pengguna mengirim OTP atau password 2FA kepada admin/pemilik website.
- Gunakan HTTPS (Vercel menyediakannya).
- Tambahkan logout yang benar dan kebijakan privasi sebelum membuka layanan ke publik.
- Review Telegram API Terms dan Security Guidelines sebelum distribusi.

## 5. Teknologi

- Vite + React + TypeScript
- `@mtcute/web` untuk MTProto di browser (WebSocket + IndexedDB)
- Lucide React
- CSS theme dengan variabel visual terpusat

## 6. Referensi

- Telegram API: https://core.telegram.org/api
- Telegram API Terms: https://core.telegram.org/api/terms
- Telegram security guidelines: https://core.telegram.org/mtproto/security_guidelines
- mtcute browser guide: https://mtcute.dev/guide/
- mtcute sign-in guide: https://mtcute.dev/guide/intro/sign-in
- mtcute web package: https://ref.mtcute.dev/modules/_mtcute_web

## Roadmap integrasi berikutnya

- Fetch dialogs dan peer list dari MTProto.
- Load chat history per peer dengan pagination.
- Send text, edit, delete, reply, reactions.
- Subscribe updates dan keep UI state synchronized.
- Media download/upload, thumbnails, voice notes.
- QR auth, archived folders, contacts, channel/group details.
- Web Worker untuk memindahkan operasi kriptografi/protokol dari main thread.
