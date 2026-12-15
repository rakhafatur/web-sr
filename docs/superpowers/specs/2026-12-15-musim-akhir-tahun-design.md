# Musim akhir tahun: tema Natal/Tahun Baru + Recap tahunan

Tanggal: 2026-12-15 · Status: disetujui di chat, menunggu review spec

Dua fitur musiman, **mobile saja** (desktop tidak berubah sama sekali):

1. **Tema musiman** — hiasan Natal lalu Tahun Baru.
2. **Recap tahunan** — kartu-kartu ala "Wrapped" untuk ladies & admin, plus
   kartu ucapan untuk pengawas.

Keduanya dinyalakan/dimatikan admin secara global, dan langsung aktif
sekarang tanpa admin perlu melakukan apa pun.

---

## 1. Saklar & jadwal

### Penyimpanan saklar admin

Pakai ulang tabel `pengaturan_menu` (`kunci`, `aktif`, `updated_at`) dengan
dua kunci baru: `musim.tema` dan `musim.recap`. Tanpa tabel/SQL baru.
`saringMenu` hanya mencocokkan kunci menu (`admin.*`, `ladies.*`,
`pengawas.*`), jadi kunci `musim.*` tidak memengaruhi menu — ditambah test
yang memastikannya. Dibaca lewat `usePengaturanMenu()` yang sudah ada (satu
query, satu cache).

### Aturan efektif (fungsi murni `src/lib/musim.ts`)

Untuk tiap saklar:

| Kondisi | Hasil |
|---|---|
| Tabel gagal dimuat / masih memuat | **mati** (hiasan yang tidak muncul tidak merugikan) |
| Tidak ada baris untuk kunci itu | ikuti **jadwal bawaan** |
| Ada baris | `aktif` di baris itu, apa pun tanggalnya |

Jadwal bawaan (tanggal lokal perangkat):

- `musim.tema`: 1 Des – 6 Jan
- `musim.recap`: 15 Des – 31 Jan

Fase tema (ditentukan tanggal saja, berlaku juga saat admin menyalakan
paksa di luar jadwal):

- **natal**: November, atau Desember tanggal 1–26
- **tahunbaru**: semua tanggal lain (dalam musim: 27 Des – 6 Jan)

Tahun di ucapan "Selamat Tahun Baru {N}": Desember → tahun depan; selain
Desember → tahun berjalan.

Tahun recap: bulan Desember → tahun berjalan; selain Desember → tahun lalu.

### Pilihan user (per perangkat)

`localStorage` kunci `sr-hiasan`: `'ikut'` (bawaan) | `'mati'`. Nilai asing →
`'ikut'`. Berlaku untuk hiasan tema **dan** kartu recap di Home.
Tema efektif = saklar admin efektif && pilihan user `'ikut'`.

### UI Pengaturan (mobile)

- Semua peran, di bawah pilihan Tema: **Hiasan musiman** — "Ikuti admin" /
  "Matikan di HP ini". Hanya tampil saat saklar admin efektif menyala.
- Admin: bagian baru **Musim akhir tahun** dengan dua saklar (`tm-switch`):
  "Tema Natal & Tahun Baru" dan "Recap tahunan". Sub-teks menyebut status
  ("Mengikuti jadwal: aktif s.d. 6 Jan" bila belum ada baris). Upsert pola
  `MenuAplikasi`.

Desktop Pengaturan tidak berubah.

---

## 2. Tema musiman

### Mekanisme

- `<html data-musim="natal|tahunbaru">` dipasang oleh komponen kecil
  `PemasangMusim` (di dalam app, setelah React Query siap) **hanya saat
  mobile** (`useMediaQuery({ maxWidth: 768 })`), dicabut saat tidak aktif.
- Splash berjalan sebelum query selesai → splash pertama sesi mungkin belum
  berhias. Diterima; tidak menambah cache localStorage untuk saklar admin
  (YAGNI).
- Token di `src/styles/musim.css`, di-scope ke media query ≤768px:
  `:root[data-musim='natal']` dan `:root[data-musim='natal'][data-theme='light']`
  (serta `tahunbaru`) menimpa `--brand-*`, `--grad-brand`, `--hero-brand-*`,
  `--grad-hero-brand`. Nilai untuk tema gelap & terang. Tidak ada hex di
  komponen.
  - Natal: merah – hijau tua – emas.
  - Tahun Baru: emas – navy – ungu malam.
  - `--hero-brand-*` tetap cukup gelap untuk teks putih di kedua tema.

### Hiasan

- **Salju** (`components/musim/Salju.tsx`): partikel CSS ringan
  (≈24 elemen, `transform` saja, `pointer-events: none`), dipakai di
  splash, login, dan `KartuHero` Beranda mobile. Tidak di halaman form/daftar.
- **Ucapan** di `KartuHero` mobile: baris kecil "Selamat Natal 🎄" /
  "Selamat Tahun Baru {N} ✨" sesuai fase.
- **Kembang api** (`components/musim/KembangApi.tsx`): 31 Des – 1 Jan, sekali
  per perangkat per tanggal (kunci `sr-kembangapi-YYYY-MM-DD`), ±2.5 detik,
  menunggu `useLayarTerbuka()`, tidak menghalangi sentuhan.
- `prefers-reduced-motion: reduce` → salju & kembang api tidak dirender.

---

## 3. Recap tahunan (mobile)

### Pintu masuk

Kartu "Recap {tahun} kamu sudah siap ✨" di Home mobile ladies, admin, dan
pengawas (disusun dari `components/beranda`), tampil bila saklar recap efektif
menyala dan pilihan user `'ikut'`. Tidak ada entri menu dan tidak ada rute:
dibuka sebagai layar penuh overlay (pola `SmartChatLayarPenuh`).

### Interaksi

Story: ketuk sisi kanan = maju, kiri = mundur, tombol tutup (X), bar progres
di atas. Tanpa maju otomatis. Angka memakai `AngkaNaik`. Animasi masuk kartu
memakai varian `components/momen/gerak.ts`. Tanpa tombol "Bagikan" (butuh
library gambar; screenshot manual cukup).

### Isi

**Ladies** — positif saja, tanpa Rupiah, kasbon, dokter, atau peringkat:

1. Pembuka: "Halo {nama_ladies}, ini {tahun}-mu"
2. Total voucher setahun (pcs, `sum(jumlah_voucher)`)
3. Bulan terbaik (pcs terbanyak)
4. Hari hadir setahun + streak hadir terpanjang (hari kalender berturut-turut)
5. Hari favorit: hari dalam seminggu dengan pcs terbanyak
6. Outlet: nilai kolom `vouchers.outlet` yang paling sering
7. Penutup: "Selamat Natal & Tahun Baru"

**Admin**:

1. Pembuka
2. Total voucher (pcs) + total untung (Rp, `sum(untung)` — dibaca dari kolom,
   tidak dihitung ulang)
3. Bulan tersibuk (pcs)
4. Top 3 ladies (pcs), nama dari join `ladies(nama_ladies)` hanya untuk label
5. Outlet terlaris (kolom `vouchers.outlet`, bukan `ladies.nama_outlet`)
6. Jumlah ladies yang bertransaksi tahun itu
7. Penutup: "Selamat Natal & Tahun Baru"

**Pengawas**: pembuka + penutup ucapan Natal & Tahun Baru. Tanpa query data.

Kartu yang datanya kosong dilewati. Bila semua kosong: pembuka + penutup.

### Data

- `features/recap/hooks/useRecapLadies(ladiesId, tahun)` dan
  `useRecapAdmin(tahun)` — React Query, `meta: { errorLabel }`, hanya `enabled`
  saat layar recap dibuka.
- Kolom (sudah terverifikasi dipakai di kode):
  - ladies: `vouchers(tanggal, jumlah_voucher, outlet)`,
    `absensi(tanggal, status)` filter `ladies_id`, `ladies(nama_ladies)`
  - admin: `vouchers(tanggal, jumlah_voucher, untung, ladies_id, outlet, ladies(nama_ladies))`
  - **verifikasi `vouchers.outlet` ke Supabase sebelum dipakai**.
- Rentang `tanggal` 1 Jan – 31 Des tahun itu. Diambil bertahap `.range()`
  per 1000 baris sampai habis (batas bawaan Supabase).
- Hadir = `status` (huruf kecil) ∈ {`kerja`, `masuk`, `hadir`}, sama dengan
  Performa Ladies.
- Semua perhitungan di `features/recap/utils/hitungRecap.ts` — fungsi murni
  `hitungRecapLadies(vouchers, absensi)` & `hitungRecapAdmin(vouchers)`,
  dengan test (termasuk: data kosong, streak melewati pergantian bulan,
  seri di bulan terbaik → bulan lebih awal).
- Memuat: skeleton kartu. Gagal: toast terpusat + layar menampilkan pembuka
  dan penutup saja.

---

## Test

- `src/lib/musim.test.ts`: jadwal bawaan (batas 1 Des, 6 Jan, 15 Des, 31 Jan,
  pergantian tahun), baris admin menimpa jadwal, tabel gagal = mati, fase
  natal/tahunbaru (26 vs 27 Des), tahun recap Des vs Jan, normalisasi pilihan
  user.
- `saringMenu` test: kunci `musim.*` tidak menyembunyikan menu apa pun.
- `hitungRecap.test.ts`: seperti di atas.
- Sebelum commit: `npx tsc -b`, `npm run lint`, `npm test`.

## Di luar cakupan

Desktop, tombol bagikan/unduh gambar, peringkat untuk ladies, Recap berisi
data pengawas, otorisasi saklar (tetap kosmetik seperti saklar menu).
