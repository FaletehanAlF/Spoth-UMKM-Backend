import { randomBytes } from 'node:crypto';

import bcrypt from 'bcrypt';

import { closeDatabasePool, pool } from '../config/database.js';
import { ADMIN_FEE } from '../config/constants.js';
import { DURATION_TYPE, type DurationType } from '../types/domain.js';
import { calculateEndDate } from '../utils/date.js';
import { calculatePrice } from '../utils/pricing.js';

/**
 * Mengisi database dengan data contoh (akun, tempat, pemesanan).
 *
 * Hanya boleh dijalankan dengan flag eksplisit:
 *   ALLOW_SEED=true npm run seed
 *
 * Script ini menolak berjalan di production dan menghapus seluruh data
 * (TRUNCATE) sebelum mengisi data contoh. Jangan jalankan pada database
 * yang berisi data nyata.
 *
 * Password akun contoh diambil dari `SEED_PASSWORD`, atau dibuat acak dan
 * TIDAK dicetak ke log. Tidak ada lagi password default yang diketahui publik.
 */

/** Menolak seed pada production atau tanpa flag eksplisit. */
function assertSeedAllowed(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Seed ditolak: NODE_ENV=production. Data production tidak boleh dihapus atau diisi data contoh.',
    );
  }

  if (process.env.ALLOW_SEED !== 'true') {
    throw new Error(
      'Seed ditolak. Jalankan dengan flag eksplisit: ALLOW_SEED=true npm run seed',
    );
  }
}

/** Password akun contoh: dari env, atau acak (tidak pernah dicetak). */
function resolveSeedPassword(): string {
  const fromEnv = process.env.SEED_PASSWORD?.trim();

  if (fromEnv) {
    return fromEnv;
  }

  return randomBytes(18).toString('base64url');
}

const PASSWORD = resolveSeedPassword();

interface SeedUser {
  nama: string;
  email: string;
  role: 'HOST' | 'TENANT';
  no_hp: string;
}

const USERS: SeedUser[] = [
  { nama: 'Budi Santoso', email: 'host@spoth.test', role: 'HOST', no_hp: '081234567890' },
  { nama: 'Siti Aminah', email: 'host2@spoth.test', role: 'HOST', no_hp: '081234567891' },
  { nama: 'Andi Wijaya', email: 'tenant@spoth.test', role: 'TENANT', no_hp: '081234567892' },
  { nama: 'Dewi Lestari', email: 'tenant2@spoth.test', role: 'TENANT', no_hp: '081234567893' },
];

interface SeedPlace {
  nama_tempat: string;
  kategori: 'LAPAK_USAHA' | 'TERAS_KOMERSIAL' | 'BOOTH_EVENT';
  deskripsi: string;
  alamat: string;
  kecamatan: string;
  harga_mingguan: number | null;
  harga_bulanan: number | null;
  foto: string[];
}

const PLACES: SeedPlace[] = [
  {
    nama_tempat: 'Teras Ruko Merdeka',
    kategori: 'TERAS_KOMERSIAL',
    deskripsi:
      'Teras ruko di pinggir jalan raya utama Depok dengan akses mudah untuk kendaraan roda dua maupun roda empat. Cocok untuk kedai kopi, gerobak makanan, atau toko kecil yang butuh lokasi strategis dan ramai pengunjung setiap hari.',
    alamat: 'Jl. Merdeka No. 12',
    kecamatan: 'Pancoran Mas',
    harga_mingguan: 150000,
    harga_bulanan: 450000,
    foto: [],
  },
  {
    nama_tempat: 'Lapak Josiah 2',
    kategori: 'LAPAK_USAHA',
    deskripsi:
      'Lapak nomor 2 di pasar rakyat dengan lalu lintas pembeli yang tinggi setiap hari. Area sudah beratap, tersedia colokan listrik, dan dekat dengan akses bongkar muat barang sehingga praktis untuk berjualan makanan maupun barang harian.',
    alamat: 'Pasar Baru Blok C No. 2',
    kecamatan: 'Pancoran Mas',
    harga_mingguan: 75000,
    harga_bulanan: null,
    foto: [],
  },
  {
    nama_tempat: 'Booth Event kecamatan chaired',
    kategori: 'BOOTH_EVENT',
    deskripsi:
      'Booth event indoor di area festival dengan kapasitas hingga 20 orang pengunjung sekaligus. Sudah dilengkapi meja, kursi, dan penerangan, cocok untuk pameran produk UMKM, bazar makanan, maupun promosi brand saat acara berlangsung.',
    alamat: 'Gedung Serbaguna Lt. 3',
    kecamatan: 'Pancoran Mas',
    harga_mingguan: 1500000,
    harga_bulanan: 4500000,
    foto: [],
  },
  {
    nama_tempat: 'Lapak Pasar OKE',
    kategori: 'LAPAK_USAHA',
    deskripsi:
      'Lapak pinggir jalan dengan akses keluar-masuk kendaraan besar, cocok untuk usaha yang butuh area parkir luas atau bongkar muat barang. Lokasi terbuka dan terlihat jelas dari jalan raya sehingga mudah ditemukan calon pembeli baru.',
    alamat: 'Jl. Raya Bogor KM 12',
    kecamatan: 'Pancoran Mas',
    harga_mingguan: null,
    harga_bulanan: 200000,
    foto: [],
  },
];

async function seed(): Promise<void> {
  assertSeedAllowed();

  console.log('[seed] ALLOW_SEED=true terdeteksi. Menghapus seluruh data lama...');

  await pool.query('TRUNCATE TABLE notifications, payments, bookings, place_images, places, users RESTART IDENTITY CASCADE');

  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  console.log('[seed] Membuat akun pengguna...');

  const userIds = new Map<string, number>();

  for (const user of USERS) {
    const result = await pool.query<{ id: number }>(
      `INSERT INTO users (nama, email, password_hash, no_hp, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [user.nama, user.email, passwordHash, user.no_hp, user.role],
    );

    userIds.set(user.email, result.rows[0].id);
  }

  console.log('[seed] Membuat data tempat...');

  const placeIds: number[] = [];

  for (const [index, place] of PLACES.entries()) {
    const hostEmail = index % 2 === 0 ? 'host@spoth.test' : 'host2@spoth.test';
    const hostId = userIds.get(hostEmail);

    const result = await pool.query<{ id: number }>(
      `INSERT INTO places (
         host_id, nama_tempat, kategori, deskripsi, alamat, kecamatan,
         harga_mingguan, harga_bulanan
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        hostId,
        place.nama_tempat,
        place.kategori,
        place.deskripsi,
        place.alamat,
        place.kecamatan,
        place.harga_mingguan,
        place.harga_bulanan,
      ],
    );

    const placeId = result.rows[0].id;
    placeIds.push(placeId);

    for (const url of place.foto) {
      await pool.query('INSERT INTO place_images (place_id, url_foto) VALUES ($1, $2)', [
        placeId,
        url,
      ]);
    }
  }

  console.log('[seed] Membuat contoh pemesanan & pembayaran...');

  const tenantId = userIds.get('tenant@spoth.test');
  const hostId = userIds.get('host@spoth.test');

  const contohPemesanan: Array<{
    place_id: number;
    tenant_id: number | undefined;
    jenis_usaha: string;
    tanggal_mulai: string;
    jumlah_durasi: number;
    tipe_durasi: DurationType;
    status: 'LUNAS' | 'MENUNGGU_PEMBAYARAN';
  }> = [
    {
      place_id: placeIds[0],
      tenant_id: tenantId,
      jenis_usaha: 'Kedai kopi',
      tanggal_mulai: '2026-12-01',
      jumlah_durasi: 3,
      tipe_durasi: DURATION_TYPE.MINGGUAN,
      status: 'LUNAS' as const,
    },
    {
      place_id: placeIds[1],
      tenant_id: tenantId,
      jenis_usaha: 'Warung Al Bait',
      tanggal_mulai: '2026-12-05',
      jumlah_durasi: 1,
      tipe_durasi: DURATION_TYPE.MINGGUAN,
      status: 'MENUNGGU_PEMBAYARAN' as const,
    },
  ];

  for (const [index, pemesanan] of contohPemesanan.entries()) {
    const kolomHarga =
      pemesanan.tipe_durasi === DURATION_TYPE.BULANAN
        ? 'harga_bulanan'
        : 'harga_mingguan';

    const placeResult = await pool.query<{ harga: string }>(
      `SELECT ${kolomHarga} AS harga FROM places WHERE id = $1`,
      [pemesanan.place_id],
    );

    const place = placeResult.rows[0];
    const harga = calculatePrice(
      Number(place.harga),
      pemesanan.jumlah_durasi,
      ADMIN_FEE,
    );
    const tanggalSelesai = calculateEndDate(
      pemesanan.tanggal_mulai,
      pemesanan.tipe_durasi,
      pemesanan.jumlah_durasi,
    );

    const kodeBooking =
      pemesanan.status === 'LUNAS'
        ? `SPOTH-${pemesanan.tanggal_mulai.replace(/-/g, '')}-${String(index + 1).padStart(4, '0')}`
        : null;

    const bookingResult = await pool.query<{ id: number }>(
      `INSERT INTO bookings (
         kode_booking, place_id, tenant_id, jenis_usaha, tanggal_mulai,
         tanggal_selesai, jumlah_durasi, tipe_durasi, total_harga, admin_fee,
         komisi_platform, pendapatan_host, status
       )
       VALUES ($1, $2, $3, $4, $5::date, $6::date, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id`,
      [
        kodeBooking,
        pemesanan.place_id,
        pemesanan.tenant_id,
        pemesanan.jenis_usaha,
        pemesanan.tanggal_mulai,
        tanggalSelesai,
        pemesanan.jumlah_durasi,
        pemesanan.tipe_durasi,
        harga.total_harga,
        harga.admin_fee,
        harga.komisi_platform,
        harga.pendapatan_host,
        pemesanan.status,
      ],
    );

    const bookingId = bookingResult.rows[0].id;

    if (pemesanan.status === 'LUNAS') {
      await pool.query(
        `INSERT INTO payments (booking_id, metode, jumlah, status, paid_at)
         VALUES ($1, 'SIMULASI', $2, 'BERHASIL', NOW())`,
        [bookingId, harga.total_harga],
      );

      await pool.query(
        `INSERT INTO notifications (user_id, judul, pesan, metadata)
         VALUES ($1, 'Pembayaran berhasil', $2, $3::jsonb)`,
        [
          pemesanan.tenant_id,
          'Pembayaran untuk tempat contoh berhasil.',
          JSON.stringify({ booking_id: String(bookingId), tipe: 'PEMBAYARAN_BERHASIL' }),
        ],
      );

      await pool.query(
        `INSERT INTO notifications (user_id, judul, pesan, metadata)
         VALUES ($1, 'Pembayaran diterima', $2, $3::jsonb)`,
        [
          hostId,
          'Tenant telah membayar tempat contoh Anda.',
          JSON.stringify({ booking_id: String(bookingId), tipe: 'PEMBAYARAN_BERHASIL' }),
        ],
      );
    }
  }

  console.log('');
  console.log('[seed] Selesai. Data contoh berhasil dibuat.');
  console.log('');
  console.log('Akun yang tersedia (password mengikuti SEED_PASSWORD atau acak):');
  console.log('  - Host   : host@spoth.test   (Budi Santoso)');
  console.log('  - Host   : host2@spoth.test  (Siti Aminah)');
  console.log('  - Tenant : tenant@spoth.test (Andi Wijaya)');
  console.log('  - Tenant : tenant2@spoth.test (Dewi Lestari)');
  console.log('');
}

seed()
  .then(async () => {
    await closeDatabasePool();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('[seed] Gagal menjalankan seed:', error);
    await closeDatabasePool();
    process.exit(1);
  });


