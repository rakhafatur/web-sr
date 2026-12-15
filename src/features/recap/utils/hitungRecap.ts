/**
 * Perhitungan Recap tahunan — fungsi murni, komponen hanya memanggil.
 *
 * Mengikuti aturan uang di CLAUDE.md: pcs dari `jumlah_voucher`, untung dari
 * kolom `untung`, outlet dari kolom `outlet` di baris transaksi — tidak ada
 * yang dihitung ulang dari harga atau diambil dari data ladies saat ini.
 */

export type BarisVoucherLadies = { tanggal: string; jumlah_voucher: number | null; outlet: string | null };
export type BarisAbsensi = { tanggal: string; status: string | null };

export type BulanPcs = { bulan: number; pcs: number };

export type RecapLadies = {
  totalPcs: number;
  /** bulan 0–11. */
  bulanTerbaik: BulanPcs | null;
  hariHadir: number;
  streakTerpanjang: number;
  /** hari 0 = Minggu … 6 = Sabtu. */
  hariFavorit: { hari: number; pcs: number } | null;
  outlet: string | null;
};

export type BarisVoucherAdmin = {
  tanggal: string;
  jumlah_voucher: number | null;
  untung: number | null;
  ladies_id: string | null;
  outlet: string | null;
  /** Hanya untuk label; dari join ladies(nama_ladies). */
  nama_ladies: string | null;
};

export type RecapAdmin = {
  totalPcs: number;
  totalUntung: number;
  bulanTersibuk: BulanPcs | null;
  topLadies: { nama: string; pcs: number }[];
  outletTerlaris: { nama: string; pcs: number } | null;
  jumlahLadies: number;
};

/** Status absensi yang dihitung hadir — sama dengan Performa Ladies. */
const STATUS_HADIR = ['kerja', 'masuk', 'hadir'];

/** 'YYYY-MM-DD' (atau timestamp) → tanggal lokal tengah hari. */
const keTanggal = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

const pcs = (n: number | null) => n ?? 0;

/** Kunci dengan nilai terbesar; seri → kunci terkecil. null kalau maks 0. */
function terbesar<K extends number | string>(peta: Map<K, number>): { kunci: K; nilai: number } | null {
  let hasil: { kunci: K; nilai: number } | null = null;
  for (const [kunci, nilai] of peta) {
    if (nilai <= 0) continue;
    if (!hasil || nilai > hasil.nilai || (nilai === hasil.nilai && kunci < hasil.kunci)) hasil = { kunci, nilai };
  }
  return hasil;
}

const tambah = <K>(peta: Map<K, number>, kunci: K, n: number) => peta.set(kunci, (peta.get(kunci) ?? 0) + n);

function pcsPerBulan(baris: { tanggal: string; jumlah_voucher: number | null }[]): BulanPcs | null {
  const peta = new Map<number, number>();
  for (const b of baris) tambah(peta, keTanggal(b.tanggal).getMonth(), pcs(b.jumlah_voucher));
  const t = terbesar(peta);
  return t ? { bulan: t.kunci, pcs: t.nilai } : null;
}

const HARI_MS = 86_400_000;

function streakTerpanjang(tanggalHadir: string[]): number {
  const hari = [...new Set(tanggalHadir)].map((t) => Math.round(keTanggal(t).getTime() / HARI_MS)).sort((x, y) => x - y);
  let terpanjang = 0;
  let sekarang = 0;
  hari.forEach((h, i) => {
    sekarang = i > 0 && h - hari[i - 1] === 1 ? sekarang + 1 : 1;
    terpanjang = Math.max(terpanjang, sekarang);
  });
  return terpanjang;
}

export function hitungRecapLadies(vouchers: BarisVoucherLadies[], absensi: BarisAbsensi[]): RecapLadies {
  const totalPcs = vouchers.reduce((n, b) => n + pcs(b.jumlah_voucher), 0);

  const perHari = new Map<number, number>();
  const perOutlet = new Map<string, number>();
  for (const b of vouchers) {
    tambah(perHari, keTanggal(b.tanggal).getDay(), pcs(b.jumlah_voucher));
    if (b.outlet) tambah(perOutlet, b.outlet, 1);
  }
  const hari = terbesar(perHari);
  const outlet = terbesar(perOutlet);

  const tanggalHadir = absensi
    .filter((a) => STATUS_HADIR.includes((a.status ?? '').toLowerCase()))
    .map((a) => a.tanggal.slice(0, 10));

  return {
    totalPcs,
    bulanTerbaik: pcsPerBulan(vouchers),
    hariHadir: new Set(tanggalHadir).size,
    streakTerpanjang: streakTerpanjang(tanggalHadir),
    hariFavorit: hari ? { hari: hari.kunci, pcs: hari.nilai } : null,
    outlet: outlet?.kunci ?? null,
  };
}

export function hitungRecapAdmin(vouchers: BarisVoucherAdmin[]): RecapAdmin {
  const perLadies = new Map<string, { nama: string; pcs: number }>();
  const perOutlet = new Map<string, number>();
  let totalPcs = 0;
  let totalUntung = 0;

  for (const b of vouchers) {
    const n = pcs(b.jumlah_voucher);
    totalPcs += n;
    totalUntung += b.untung ?? 0;
    if (b.outlet) tambah(perOutlet, b.outlet, n);
    if (b.ladies_id) {
      const l = perLadies.get(b.ladies_id) ?? { nama: b.nama_ladies || 'Tanpa nama', pcs: 0 };
      l.pcs += n;
      perLadies.set(b.ladies_id, l);
    }
  }

  const outlet = terbesar(perOutlet);
  const topLadies = [...perLadies.values()]
    .filter((l) => l.pcs > 0)
    .sort((x, y) => y.pcs - x.pcs || x.nama.localeCompare(y.nama))
    .slice(0, 3);

  return {
    totalPcs,
    totalUntung,
    bulanTersibuk: pcsPerBulan(vouchers),
    topLadies,
    outletTerlaris: outlet ? { nama: outlet.kunci, pcs: outlet.nilai } : null,
    jumlahLadies: perLadies.size,
  };
}
