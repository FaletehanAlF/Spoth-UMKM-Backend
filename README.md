# SPOTH UMKM Backend

REST API dan server realtime untuk SPOTH UMKM, marketplace penyewaan lapak usaha. Melayani aplikasi Android dan web Flutter dari satu sumber data.

[![Node](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.com)
[![Endpoints](https://img.shields.io/badge/REST%20endpoint-54-2EA043)](#daftar-endpoint)

Frontend: [FaletehanAlF/Spoth-UMKM-Frontend](https://github.com/FaletehanAlF/Spoth-UMKM-Frontend)

API produksi: https://spoth-umkm-api.vercel.app/api

## Masalah yang diselesaikan

Penyewaan lapak usaha masih dikerjakan secara manual. Pemilik mencatat jadwal di buku atau catatan ponsel, lalu menjawab pertanyaan calon penyewa satu per satu lewat telepon dan chat pribadi. Cara ini punya tiga akibat yang mahal.

Jadwal bisa keliru. Tanpa pemeriksaan terpusat, dua orang dapat menyewa lapak yang sama pada tanggal yang sama, dan pemilik baru sadar setelah keduanya datang.

Status pembayaran tidak jelas. Uang masuk lewat transfer pribadi tanpa catatan resmi, sehingga pemilik sulit membuktikan siapa sudah membayar dan penyewa sulit membuktikan dirinya sudah membayar.

Riwayat transaksi dan percakapan hilang. Percakapan tersebar di banyak aplikasi, sedangkan pesanan hanya tercatat di ingatan atau buku yang mudah rusak.

Kementerian UMKM memperkirakan jumlah UMKM mencapai 56,14 juta unit usaha dengan sumbangan 59,64 persen terhadap PDB nasional (Peraturan Menteri UMKM Nomor 3 Tahun 2025). Selama proses sewanya masih manual, sebagian dari mereka tetap kesulitan mendapat lokasi usaha yang layak dan terjangkau.

## Solusi

Backend ini memusatkan seluruh proses sewa dalam satu sumber kebenaran.

Jadwal diperiksa di server sebelum pesanan dibuat. Setiap permintaan pemesanan dibandingkan dengan pesanan aktif pada tempat yang sama, dan permintaan yang tanggalnya beririsan ditolak dengan pesan yang jelas. Pemilik tidak perlu lagi memeriksa buku jadwal.

Pembayaran dicatat sebagai transaksi resmi. Server membuat transaksi Midtrans Snap, menyimpan token dan URL pembayaran, lalu menerima webhook dari Midtrans. Status pesanan berubah menjadi LUNAS hanya setelah tanda tangan webhook diverifikasi.

Bukti sewa diterbitkan sistem. Setelah pembayaran berhasil, server membuat kode booking unik yang menjadi dasar E-Pass berisi QR.

Percakapan dan notifikasi tersimpan. Chat berjalan melalui HTTP dan Socket.IO, sehingga pesan, status dibaca, blokir kontak, dan riwayat pembersihan chat tercatat per pengguna.

## Arsitektur

Setiap permintaan melewati lapisan yang sama dan mudah ditelusuri saat ada masalah.

| Lapisan | Folder | Tanggung jawab |
|---|---|---|
| Route | `src/routes` | Memetakan URL, memasang autentikasi, otorisasi peran, dan validasi |
| Validasi | `src/validators` | Skema Zod untuk body, query, dan parameter |
| Controller | `src/controllers` | Membaca permintaan, memanggil service, menyusun respons |
| Service | `src/services` | Aturan bisnis, query SQL, dan pemanggilan layanan luar |
| Data | `src/config/database.ts` | Connection pool PostgreSQL dengan TLS |
| Realtime | `src/config/socket.ts` | Socket.IO untuk chat dan notifikasi |

Respons API selalu berbentuk sama: `success`, `message`, dan `data`. Penanganan galat dipusatkan pada `src/middlewares/error.middleware.ts`, sehingga klien menerima kode status dan pesan yang konsisten.

## Daftar endpoint

54 endpoint, dikelompokkan per modul. Semua di bawah prefiks `/api`.

### Autentikasi dan pengguna

| Metode | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/auth/register` | publik | Membuat akun Host atau Tenant |
| POST | `/auth/login` | publik | Masuk dan menerima token JWT |
| POST | `/auth/logout` | login | Menaikkan versi token sehingga sesi lama berakhir |
| GET | `/users/me` | login | Profil pengguna yang sedang masuk |
| PATCH | `/users/me` | login | Mengubah nama, nomor HP, atau foto profil |

### Tempat dan kategori

| Metode | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/places` | publik | Pencarian, filter, dan urutan tempat |
| GET | `/places/:id` | publik | Detail tempat |
| GET | `/places/:id/availability` | publik | Jadwal yang sudah terpakai |
| GET | `/places/mine` | Host | Daftar tempat milik Host |
| GET | `/places/mine/summary` | Host | Ringkasan untuk dashboard |
| POST | `/places` | Host | Menambah tempat |
| PATCH | `/places/:id` | Host | Mengubah tempat |
| DELETE | `/places/:id` | Host | Menghapus tempat, ditolak bila masih ada pesanan aktif |
| GET | `/categories` | publik | Kategori bawaan dan kategori buatan Host |
| POST | `/uploads/photo` | login | Unggah foto ke Cloudinary |
| POST | `/uploads/image` | login | Nama alternatif endpoint unggah |

### Pemesanan

| Metode | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/bookings` | login | Riwayat, dipisah menurut peran |
| GET | `/bookings/:id` | login | Detail pesanan |
| GET | `/bookings/preview-price` | Tenant | Pratinjau biaya sebelum memesan |
| POST | `/bookings` | Tenant | Membuat pesanan setelah jadwal diperiksa |
| POST | `/bookings/:id/cancel` | Tenant | Membatalkan pesanan yang belum dibayar |
| POST | `/bookings/:id/cancel-by-host` | Host | Membatalkan pesanan pada tempatnya |

### Pembayaran

| Metode | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/payments/:id` | Tenant | Membuat transaksi Midtrans Snap |
| POST | `/payments/:id/sync` | login | Menyinkronkan status dari Midtrans |
| GET | `/payments/:id` | login | Detail pembayaran |
| POST | `/payments/webhook` | Midtrans | Menerima notifikasi, diverifikasi tanda tangannya |
| GET | `/payments/midtrans/health` | publik | Diagnostik key Midtrans di luar produksi |

### E-Pass

| Metode | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/epass/:id` | login | Kode booking dan QR, hanya untuk pesanan LUNAS |

### Chat

Tersedia dua jalur: chat berdasarkan pesanan, dan chat langsung dari halaman detail tempat tanpa perlu memesan.

| Metode | Endpoint | Keterangan |
|---|---|---|
| GET | `/chat/conversations` | Daftar percakapan beserta pesan terakhir |
| GET | `/chat/:bookingId/messages` | Isi percakapan sebuah pesanan |
| POST | `/chat/:bookingId/messages` | Mengirim pesan |
| PATCH | `/chat/:bookingId/messages/:messageId` | Mengubah pesan sendiri |
| DELETE | `/chat/:bookingId/messages/:messageId` | Menghapus pesan sendiri |
| DELETE | `/chat/:bookingId/messages` | Membersihkan riwayat untuk pengguna yang meminta |
| POST | `/chat/:bookingId/read` | Menandai pesan sudah dibaca |
| GET | `/chat/:bookingId/block-status` | Status blokir kontak |
| POST | `/chat/:bookingId/block` | Memblokir kontak |
| DELETE | `/chat/:bookingId/block` | Membuka blokir |
| GET | `/chat/place/:placeId/messages` | Percakapan dari halaman detail tempat |
| POST | `/chat/place/:placeId/messages` | Mengirim pesan dari detail tempat |
| PATCH | `/chat/place/:placeId/messages/:messageId` | Mengubah pesan |
| DELETE | `/chat/place/:placeId/messages/:messageId` | Menghapus pesan |
| DELETE | `/chat/place/:placeId/messages` | Membersihkan percakapan tempat |
| POST | `/chat/place/:placeId/read` | Menandai sudah dibaca |
| GET | `/chat/place/:placeId/block-status` | Status blokir |
| POST | `/chat/place/:placeId/block` | Memblokir kontak |
| DELETE | `/chat/place/:placeId/block` | Membuka blokir |

### Notifikasi dan sistem

| Metode | Endpoint | Keterangan |
|---|---|---|
| GET | `/notifications` | Daftar notifikasi |
| GET | `/notifications/summary` | Jumlah belum dibaca |
| POST | `/notifications/read-all` | Menandai semua sudah dibaca |
| PATCH | `/notifications/:id/read` | Menandai satu sudah dibaca |
| DELETE | `/notifications/:id` | Menghapus satu notifikasi |
| DELETE | `/notifications` | Menghapus semua notifikasi |
| GET | `/health` | Status server dan koneksi database |

## Aturan bisnis

Angka dan aturan ini dikumpulkan di `src/config/constants.ts` dan `src/types/domain.ts`, bukan disebar sebagai angka lepas di dalam kode.

| Aturan | Nilai | Alasan |
|---|---|---|
| Biaya admin | Rp2.000 per pesanan | Tetap, bukan persentase, sehingga pemilik menerima harga sewa utuh |
| Pendapatan platform | Sama dengan biaya admin | Satu sumber pendapatan yang mudah dijelaskan ke pengguna |
| Durasi mingguan | 7 hari per paket | Mengikuti kalender minggu |
| Durasi bulanan | 30 hari per paket | Tetap 30 hari agar perhitungan tidak bergantung panjang bulan |
| Batas sewa | 3 minggu atau 6 bulan | Membatasi satu transaksi agar jadwal tetap terbuka untuk penyewa lain |
| Tanggal awal dan akhir | Ikut dihitung sebagai hari sewa | Sesuai kebiasaan sewa lapak harian |
| Total tagihan | Harga satuan dikali jumlah paket, ditambah biaya admin | Rincian yang sama ditampilkan pada pratinjau, pembayaran, dan E-Pass |
| Bentrok jadwal | Ditolak bila rentang tanggal beririsan dengan pesanan MENUNGGU_PEMBAYARAN atau LUNAS pada tempat yang sama | Mencegah double booking |
| Foto tempat | 1 sampai 6 foto, maksimal 5 MB per foto, format JPEG, PNG, atau WebP | Menjaga kualitas galeri dan ukuran unggahan |
| Pagination | 12 baris secara bawaan, maksimal 100 | Membatasi beban query |
| Status pesanan | MENUNGGU_PEMBAYARAN, LUNAS, DIBATALKAN | Tiga keadaan yang dipakai di seluruh sistem |
| Status pembayaran | PENDING, BERHASIL, GAGAL, EXPIRED, DIBATALKAN | Mengikuti status Midtrans |

## Keamanan

- Kata sandi disimpan sebagai hash bcrypt, bukan teks asli, dengan panjang 8 sampai 72 byte.
- Autentikasi memakai JWT. Logout menaikkan `users.token_version`, sehingga seluruh token lama milik pengguna itu ditolak, bukan hanya perangkat yang logout.
- Otorisasi berbasis peran: endpoint tulis tempat hanya untuk Host, pemesanan dan pembayaran hanya untuk Tenant, dan setiap query menyaring data menurut pemiliknya.
- Helmet memasang header keamanan HTTP pada setiap respons.
- Rate limiter membatasi permintaan pada seluruh `/api`, serta batas lebih ketat untuk login, registrasi, dan unggah foto.
- Seluruh input divalidasi dengan skema Zod sebelum menyentuh service.
- CORS memakai allowlist origin. Di produksi, server menolak start bila `CORS_ORIGINS` kosong atau berisi `*`.
- Koneksi database memakai TLS dengan verifikasi sertifikat, memakai CA khusus bila disediakan.
- `TRUST_PROXY=true` ditolak saat start karena header `X-Forwarded-For` bisa dipalsukan untuk melewati rate limiter. Nilai yang diterima adalah jumlah hop atau daftar IP proxy.
- Webhook Midtrans diverifikasi memakai Signature Secret Key atau Server Key sebelum status pembayaran diubah, sehingga permintaan palsu tidak bisa menandai pesanan lunas.
- Konfigurasi kritis diperiksa saat start di produksi: `JWT_SECRET` minimal 32 karakter, `MIDTRANS_SERVER_KEY` wajib, dan CORS tidak boleh kosong. Server menolak berjalan dengan konfigurasi setengah jadi.

## Database

PostgreSQL, 11 tabel aplikasi dan 1 tabel penanda migrasi. Skema dibentuk oleh 35 berkas migrasi berurutan di `database/migrations`, dari `000_reset_legacy_schema.sql` sampai `034_add_chat_clear_markers.sql`.

| Tabel | Isi |
|---|---|
| `users` | Host dan Tenant dalam satu tabel, dibedakan kolom `role` |
| `places` | Tempat yang disewakan, termasuk harga mingguan dan bulanan |
| `place_images` | Foto tempat, 1 sampai 6 per tempat |
| `categories` | Kategori bawaan dan kategori buatan Host |
| `bookings` | Pesanan, termasuk rincian biaya dan kode booking E-Pass |
| `payments` | Percobaan pembayaran Midtrans, boleh lebih dari satu per pesanan |
| `notifications` | Notifikasi per pengguna |
| `chat_messages` | Pesan chat, terhubung ke pesanan atau ke tempat |
| `chat_read_markers` | Waktu terakhir percakapan dibaca |
| `chat_blocks` | Daftar kontak yang diblokir |
| `chat_clear_markers` | Waktu chat dibersihkan per pengguna |
| `app_meta.schema_migrations` | Catatan migrasi yang sudah dijalankan |

Relasi utama: `places.host_id` ke `users`, `place_images.place_id` ke `places`, `bookings.place_id` ke `places` dengan hapus dibatasi, `bookings.tenant_id` ke `users`, `payments.booking_id` ke `bookings`, dan `notifications.user_id` ke `users`.

Beberapa keputusan skema yang perlu diketahui sebelum mengubahnya:

- `payments.booking_id` sengaja tidak unik. Satu pesanan boleh punya beberapa percobaan pembayaran, karena transaksi yang kedaluwarsa dapat diganti transaksi baru.
- Tiga tabel penanda chat memakai kunci utama gabungan `(user_id, contact_id)`, sehingga satu baris mewakili satu pasangan pengguna.
- E-Pass bukan tabel. Datanya dibentuk dari `bookings.kode_booking` dan status LUNAS.
- Membersihkan chat hanya menyimpan waktu pada `chat_clear_markers`; pesan lawan bicara tidak ikut terhapus.

## Menjalankan di komputer sendiri

### Prasyarat

- Node.js 20 atau lebih baru
- Database PostgreSQL (Neon di produksi, PostgreSQL lokal untuk pengembangan)
- Akun Cloudinary untuk unggah foto
- Akun Midtrans, mode sandbox cukup untuk mencoba pembayaran

### Langkah

```bash
npm install
cp .env.example .env
npm run dev
```

Isi `.env` sebelum menjalankan. Server berjalan pada `PORT` yang ditulis di `.env`. Aplikasi Flutter memakai `3004` secara bawaan, jadi samakan nilainya bila ingin langsung terhubung tanpa mengubah kode frontend.

Menyiapkan tabel:

```bash
npm run migrate
```

Mengisi data contoh, hanya untuk database kosong karena perintah ini menghapus data lebih dulu:

```bash
ALLOW_SEED=true npm run seed
```

### Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server dengan pemuatan ulang otomatis |
| `npm run build` | Mengompilasi TypeScript ke `dist` |
| `npm start` | Menjalankan hasil build |
| `npm run typecheck` | Memeriksa tipe tanpa menghasilkan berkas |
| `npm run migrate` | Menjalankan migrasi database |
| `npm run seed` | Mengisi data contoh, wajib dengan `ALLOW_SEED=true` |

## Environment variable

| Nama | Keterangan |
|---|---|
| `PORT` | Port server |
| `NODE_ENV` | `development` atau `production` |
| `DATABASE_URL` | Connection string PostgreSQL (dipakai lebih dulu daripada `DB_*`; diisi otomatis oleh integrasi Neon di Vercel) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Kredensial PostgreSQL untuk lokal bila `DATABASE_URL` tidak diisi |
| `DB_SSL` | `true` untuk koneksi TLS |
| `DB_SSL_CA` | Path atau isi sertifikat CA (opsional; tanpa ini verifikasi memakai CA publik sistem) |
| `JWT_SECRET` | Kunci token, minimal 32 karakter di produksi |
| `JWT_EXPIRES_IN` | Masa berlaku token, bawaan `1d` |
| `CORS_ORIGINS` | Daftar origin yang diizinkan, dipisah koma |
| `TRUST_PROXY` | Jumlah hop proxy, jangan diisi `true` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Kredensial Cloudinary |
| `CLOUDINARY_FOLDER` | Folder penyimpanan foto, bawaan `spoth-umkm` |
| `MIDTRANS_SERVER_KEY` | Kunci server Midtrans |
| `MIDTRANS_SIGNATURE_SECRET_KEY` | Kunci verifikasi tanda tangan webhook |
| `MIDTRANS_IS_PRODUCTION` | `false` untuk sandbox, `true` untuk uang nyata |
| `ALLOW_SEED` | Harus `true` agar perintah seed mau berjalan |

Cara mendapat CA database: salin sertifikat CA dari penyedia database (Aiven, Neon, dan lainnya), lalu isi `DB_SSL_CA` dengan path berkas (misalnya `./certs/aiven-ca.pem`) atau isi sertifikatnya langsung. Di Vercel, gunakan `DB_SSL_CA_BASE64` bila nilai panjang perlu dikirim lewat CLI.

Catatan keamanan: user database untuk runtime sebaiknya bukan user admin. Cukup beri hak `SELECT`, `INSERT`, `UPDATE`, dan `DELETE` tanpa hak DDL.

## Deployment

Backend berjalan sebagai Vercel Function, database PostgreSQL di Neon, foto di Cloudinary, dan pembayaran di Midtrans. Alamat produksi: `https://spoth-umkm-api.vercel.app/api`.

Langkah ringkas:

1. Pasang Vercel CLI, login dengan `vercel login`, lalu hubungkan folder ini ke project dengan `vercel link --project spoth-umkm-api`.
2. Isi environment variable pada project Vercel (bisa lewat dashboard atau `vercel env add`). Nilai rahasia tidak boleh masuk repositori.
3. Bila database belum ada, buat dari Marketplace Vercel dengan `vercel integration add neon`. Integrasi mengisi `DATABASE_URL` otomatis; skema tabel dibuat dari `database/current-schema.sql`.
4. Deploy dengan `vercel deploy --prod`. Semua request diarahkan ke `api/index.ts` lewat `vercel.json`, termasuk koneksi WebSocket Socket.IO.
5. Isi `NODE_ENV=production`. Server menolak berjalan bila konfigurasi kritis belum lengkap, jadi kegagalan deploy pertama biasanya menandakan variabel yang belum diisi.
6. Buka `/api/health` untuk memastikan server dan database terhubung.
7. Daftarkan URL webhook Midtrans, yaitu `https://spoth-umkm-api.vercel.app/api/payments/webhook`.
8. Isi `CORS_ORIGINS` dengan alamat frontend web yang dipakai. Aplikasi Android tidak mengirim origin sehingga tidak terpengaruh CORS.

Catatan: fungsi dijalankan di region `iad1` agar dekat dengan database Neon (US East). Socket.IO berjalan di fungsi yang sama; satu koneksi WebSocket dibatasi durasi maksimum fungsi, lalu aplikasi menyambung ulang otomatis.

Health check mengembalikan `200` beserta `database: connected` saat database terjangkau, dan `503` saat tidak. Saat dokumen ini ditulis, API produksi menjawab `200` dengan database terhubung.

Rate limiter memakai penyimpanan memori. Bila server dijalankan lebih dari satu instance, gunakan penyimpanan bersama seperti Redis agar batas berlaku menyeluruh.

## Pengujian

Pemeriksaan tipe:

```bash
npm run typecheck
```

Backend belum memiliki suite tes otomatis; perintah `npm test` masih mengeluarkan pesan bahwa tes belum dikonfigurasi. Pengujian perilaku dilakukan lewat blackbox testing terhadap API yang berjalan, dengan rincian pada bagian Dokumentasi di bawah. Pemeriksaan cepat setelah deploy dapat memakai daftar berikut:

1. `GET /api/health` mengembalikan `success: true` dengan `database: connected`.
2. Register dan login berhasil untuk peran Host dan Tenant.
3. Host dapat menambah, mengubah, dan menghapus tempat.
4. Pemesanan ditolak saat tanggalnya bentrok dengan pesanan aktif.
5. Pembayaran sandbox mengubah status pesanan menjadi LUNAS lewat webhook.
6. Notifikasi realtime muncul saat ada pesan atau perubahan status.

Aplikasi Flutter di sisi klien memiliki 77 widget test yang dijalankan dengan `flutter test` pada repo frontend.

## Struktur folder

```text
Spoth-UMKM-Beckend/
├── src/
│   ├── app.ts                 pemasangan middleware dan route
│   ├── server.ts              titik masuk server
│   ├── config/                env, database, cloudinary, midtrans, socket
│   ├── controllers/           pembacaan permintaan dan penyusunan respons
│   ├── middlewares/           autentikasi, otorisasi, validasi, rate limit, unggah, galat
│   ├── routes/                pemetaan endpoint
│   ├── services/              aturan bisnis dan query database
│   ├── types/                 tipe domain dan label status
│   ├── utils/                 perhitungan harga, tanggal, pagination
│   └── validators/            skema Zod
├── database/
│   ├── migrations/            migrasi berurutan 000 sampai 034
│   └── seeds/                 data contoh
├── certs/                     sertifikat CA database (opsional)
├── .env.example
├── package.json
└── tsconfig.json
```

## Dokumentasi

Dokumen rekayasa tidak disimpan di repositori ini karena ukurannya. Keduanya tersedia dari penulis bila diperlukan.

- SRS SPOTH UMKM memuat ruang lingkup, kebutuhan fungsional dan non-fungsional, use case, 12 activity diagram, class diagram, ERD dengan notasi Chen, skema 11 tabel, hasil pengujian blackbox, dan langkah deployment.
- Rekap pengujian memuat 82 test case blackbox pada 21 modul, dibagi ke 37 test case Equivalence Partitioning, 15 Boundary Value Analysis, 14 Decision Table, dan 16 State Transition, serta 16 temuan bug beserta perbaikannya.
- Skema database dan riwayat perubahannya ada di `database/migrations`, 35 berkas berurutan dari `000` sampai `034`.

## Penulis

Faletehan Al Farabi, XI RPL 2, SMK Taruna Bhakti Depok.
