-- Snapshot data contoh SPOTH UMKM.
-- Dihasilkan dari src/database/seed.ts setelah perbaikan skema paket mingguan dan bulanan.
--
-- Catatan: file ini hanya SALINAN data contoh, bukan sumber utama.
-- Sumber utama data contoh adalah src/database/seed.ts.
-- Gunakan ALLOW_SEED=true npm run seed untuk mengisi ulang database.
--
-- Kata sandi pada baris users adalah hash contoh. Nilainya bukan rahasia
-- produksi dan dipakai hanya untuk data uji lokal.

TRUNCATE TABLE notifications, payments, bookings, place_images, places, users RESTART IDENTITY CASCADE;

INSERT INTO users (id, nama, email, password_hash, no_hp, role) VALUES
  (1, 'Budi Santoso', 'host@spoth.test', '$2b$12$u4ZG4fvd3fhJ5LZdPqjWduhtbzjP6h2FFT4m//T8lMTTKP.8DZgl.', '081234567890', 'HOST'),
  (2, 'Siti Aminah', 'host2@spoth.test', '$2b$12$u4ZG4fvd3fhJ5LZdPqjWduhtbzjP6h2FFT4m//T8lMTTKP.8DZgl.', '081234567891', 'HOST'),
  (3, 'Andi Wijaya', 'tenant@spoth.test', '$2b$12$u4ZG4fvd3fhJ5LZdPqjWduhtbzjP6h2FFT4m//T8lMTTKP.8DZgl.', '081234567892', 'TENANT'),
  (4, 'Dewi Lestari', 'tenant2@spoth.test', '$2b$12$u4ZG4fvd3fhJ5LZdPqjWduhtbzjP6h2FFT4m//T8lMTTKP.8DZgl.', '081234567893', 'TENANT');

INSERT INTO places (id, host_id, nama_tempat, kategori, deskripsi, alamat, kecamatan, harga_mingguan, harga_bulanan) VALUES
  (1, 1, 'Teras Ruko Merdeka', 'TERAS_KOMERSIAL', 'Teras ruko di pinggir jalan raya utama Depok dengan akses mudah untuk kendaraan roda dua maupun roda empat. Cocok untuk kedai kopi, gerobak makanan, atau toko kecil yang butuh lokasi strategis dan ramai pengunjung setiap hari.', 'Jl. Merdeka No. 12', 'Pancoran Mas', 150000.00, 450000.00),
  (2, 2, 'Lapak Josiah 2', 'LAPAK_USAHA', 'Lapak nomor 2 di pasar rakyat dengan lalu lintas pembeli yang tinggi setiap hari. Area sudah beratap, tersedia colokan listrik, dan dekat dengan akses bongkar muat barang sehingga praktis untuk berjualan makanan maupun barang harian.', 'Pasar Baru Blok C No. 2', 'Pancoran Mas', 75000.00, NULL),
  (3, 1, 'Booth Event kecamatan chaired', 'BOOTH_EVENT', 'Booth event indoor di area festival dengan kapasitas hingga 20 orang pengunjung sekaligus. Sudah dilengkapi meja, kursi, dan penerangan, cocok untuk pameran produk UMKM, bazar makanan, maupun promosi brand saat acara berlangsung.', 'Gedung Serbaguna Lt. 3', 'Pancoran Mas', 1500000.00, 4500000.00),
  (4, 2, 'Lapak Pasar OKE', 'LAPAK_USAHA', 'Lapak pinggir jalan dengan akses keluar-masuk kendaraan besar, cocok untuk usaha yang butuh area parkir luas atau bongkar muat barang. Lokasi terbuka dan terlihat jelas dari jalan raya sehingga mudah ditemukan calon pembeli baru.', 'Jl. Raya Bogor KM 12', 'Pancoran Mas', NULL, 200000.00);

INSERT INTO bookings (id, kode_booking, place_id, tenant_id, jenis_usaha, tanggal_mulai, tanggal_selesai, jumlah_durasi, tipe_durasi, total_harga, admin_fee, komisi_platform, pendapatan_host, status) VALUES
  (1, 'SPOTH-20261201-0001', 1, 3, 'Kedai kopi', '2026-12-01', '2026-12-21', 3, 'MINGGUAN', 452000.00, 2000.00, 2000.00, 450000.00, 'LUNAS'),
  (2, NULL, 2, 3, 'Warung Al Bait', '2026-12-05', '2026-12-11', 1, 'MINGGUAN', 77000.00, 2000.00, 2000.00, 75000.00, 'MENUNGGU_PEMBAYARAN');

INSERT INTO payments (id, booking_id, metode, jumlah, status, paid_at) VALUES
  (1, 1, 'SIMULASI', 452000.00, 'BERHASIL', NOW());

INSERT INTO notifications (id, user_id, judul, pesan, metadata) VALUES
  (1, 3, 'Pembayaran berhasil', 'Pembayaran untuk tempat contoh berhasil.', '{"booking_id":"1","tipe":"PEMBAYARAN_BERHASIL"}'::jsonb),
  (2, 1, 'Pembayaran diterima', 'Tenant telah membayar tempat contoh Anda.', '{"booking_id":"1","tipe":"PEMBAYARAN_BERHASIL"}'::jsonb);
