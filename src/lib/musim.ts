/**
 * Musim akhir tahun — tema Natal/Tahun Baru & Recap tahunan (mobile saja).
 *
 * Saklar admin berlaku untuk semua pengguna, disimpan sebagai baris
 * `musim.tema` / `musim.recap` di tabel `pengaturan_menu` (kunci asing bagi
 * saringMenu, jadi tidak memengaruhi menu). Aturannya:
 *  - tabel masih memuat / gagal dimuat → status terakhir yang tersimpan di
 *    perangkat (supaya splash tidak biru dulu lalu berganti); belum pernah
 *    tersimpan → mati (hiasan yang tidak muncul tidak merugikan siapa pun);
 *  - belum ada baris → ikut jadwal bawaan (tema 1 Des–6 Jan, recap
 *    15 Des–31 Jan), jadi otomatis menyala tanpa admin melakukan apa pun;
 *  - ada baris → pilihan admin, apa pun tanggalnya.
 *
 * Di atas itu tiap perangkat bisa memilih "Matikan di HP ini" (localStorage,
 * bawaan: ikut admin). Semua tanggal memakai waktu lokal perangkat.
 */

export type KunciMusim = 'musim.tema' | 'musim.recap';
export const KUNCI_MUSIM = { tema: 'musim.tema', recap: 'musim.recap' } as const satisfies Record<
  string,
  KunciMusim
>;

export type FaseMusim = 'natal' | 'tahunbaru';
export type PilihanHiasan = 'ikut' | 'mati';
export const KUNCI_HIASAN = 'sr-hiasan';

const DESEMBER = 11;
const JANUARI = 0;
const NOVEMBER = 10;

/** Jadwal bawaan saat admin belum pernah menekan saklarnya. */
export function dalamJadwal(kunci: KunciMusim, tgl: Date): boolean {
  const bulan = tgl.getMonth();
  const hari = tgl.getDate();
  if (kunci === 'musim.tema') return bulan === DESEMBER || (bulan === JANUARI && hari <= 6);
  return (bulan === DESEMBER && hari >= 15) || bulan === JANUARI;
}

type BarisSaklar = { kunci: string; aktif: boolean };

/** Keadaan satu saklar admin: dinyalakan, dimatikan, atau belum pernah
    disentuh (ikut jadwal). Inilah yang disimpan di cache perangkat — bukan
    hasil akhirnya — supaya jadwal tetap dihitung dengan tanggal hari ini. */
export type StatusSaklar = 'nyala' | 'mati' | 'jadwal';

export function statusSaklar(kunci: KunciMusim, saklar: readonly BarisSaklar[]): StatusSaklar {
  const baris = saklar.find((s) => s.kunci === kunci);
  if (!baris) return 'jadwal';
  return baris.aktif ? 'nyala' : 'mati';
}

export function berlaku(kunci: KunciMusim, status: StatusSaklar, tgl: Date): boolean {
  return status === 'jadwal' ? dalamJadwal(kunci, tgl) : status === 'nyala';
}

/**
 * Saklar yang berlaku. `saklar` undefined = tabel belum/gagal dimuat: pakai
 * `cadangan` (status terakhir yang tersimpan di perangkat) kalau ada, supaya
 * splash tidak sempat tampil tanpa tema lalu berganti. Tanpa cadangan = mati.
 */
export function saklarEfektif(
  kunci: KunciMusim,
  saklar: readonly BarisSaklar[] | undefined,
  tgl: Date,
  cadangan?: StatusSaklar | null
): boolean {
  if (saklar) return berlaku(kunci, statusSaklar(kunci, saklar), tgl);
  return cadangan ? berlaku(kunci, cadangan, tgl) : false;
}

// ===== Cache status saklar admin di perangkat =====

export const KUNCI_CACHE_MUSIM = 'sr-musim-saklar';
export type CacheMusim = { tema: StatusSaklar; recap: StatusSaklar };

export function cacheDariSaklar(saklar: readonly BarisSaklar[]): CacheMusim {
  return { tema: statusSaklar(KUNCI_MUSIM.tema, saklar), recap: statusSaklar(KUNCI_MUSIM.recap, saklar) };
}

const STATUS_SAH: StatusSaklar[] = ['nyala', 'mati', 'jadwal'];

/** Isi cache yang rusak/asing = tidak ada cache (bukan ditebak). */
export function bacaCacheMusim(mentah: string | null | undefined): CacheMusim | null {
  if (!mentah) return null;
  try {
    const c = JSON.parse(mentah) as Partial<CacheMusim>;
    if (STATUS_SAH.includes(c.tema as StatusSaklar) && STATUS_SAH.includes(c.recap as StatusSaklar)) {
      return { tema: c.tema as StatusSaklar, recap: c.recap as StatusSaklar };
    }
  } catch {
    // jatuh ke null
  }
  return null;
}

/** Fase yang dipasang saat app baru dibuka, sebelum Supabase menjawab. */
export function musimAwal(opsi: {
  cache: CacheMusim | null;
  hiasan: PilihanHiasan;
  tgl: Date;
  mobile: boolean;
}): FaseMusim | null {
  const { cache, hiasan, tgl, mobile } = opsi;
  if (!mobile || hiasan === 'mati' || !cache) return null;
  return berlaku(KUNCI_MUSIM.tema, cache.tema, tgl) ? faseMusim(tgl) : null;
}

/** Natal: November atau 1–26 Desember. Tanggal lain: Tahun Baru (juga saat
    admin menyalakan paksa di luar jadwal). */
export function faseMusim(tgl: Date): FaseMusim {
  const bulan = tgl.getMonth();
  if (bulan === NOVEMBER || (bulan === DESEMBER && tgl.getDate() <= 26)) return 'natal';
  return 'tahunbaru';
}

/** Tahun di ucapan "Selamat Tahun Baru {N}". */
export function tahunBaruBerikut(tgl: Date): number {
  return tgl.getMonth() === DESEMBER ? tgl.getFullYear() + 1 : tgl.getFullYear();
}

/** Tahun yang direkap: Desember = tahun berjalan, selain itu tahun lalu. */
export function tahunRecap(tgl: Date): number {
  return tgl.getMonth() === DESEMBER ? tgl.getFullYear() : tgl.getFullYear() - 1;
}

export function normalkanHiasan(nilai: string | null | undefined): PilihanHiasan {
  return nilai === 'mati' ? 'mati' : 'ikut';
}

// ===== Cache di localStorage (bisa tidak tersedia: mode privat, dsb.) =====

let cacheSaatIni: CacheMusim | null | undefined;

export function cacheTersimpan(): CacheMusim | null {
  if (cacheSaatIni === undefined) {
    try {
      cacheSaatIni = bacaCacheMusim(window.localStorage.getItem(KUNCI_CACHE_MUSIM));
    } catch {
      cacheSaatIni = null;
    }
  }
  return cacheSaatIni;
}

/** Dipanggil setiap kali saklar dari Supabase termuat (PemasangMusim). */
export function simpanCacheMusim(cache: CacheMusim) {
  cacheSaatIni = cache;
  try {
    window.localStorage.setItem(KUNCI_CACHE_MUSIM, JSON.stringify(cache));
  } catch {
    // Tidak tersimpan — pembukaan berikutnya menunggu Supabase seperti dulu.
  }
}

/**
 * Dipanggil sekali di main.tsx, SEBELUM React merender splash: pasang
 * data-musim dari cache supaya splash pertama sudah bertema, bukan biru dulu
 * lalu berganti. PemasangMusim mengambil alih setelah itu.
 */
export function mulaiMusim() {
  const mobile = typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 768px)').matches;
  const fase = musimAwal({ cache: cacheTersimpan(), hiasan: storeHiasan.get(), tgl: new Date(), mobile });
  if (fase) document.documentElement.setAttribute('data-musim', fase);
}

// ===== Pilihan perangkat (pola store yang sama dengan lib/tema.ts) =====

function bacaHiasan(): PilihanHiasan {
  try {
    return normalkanHiasan(window.localStorage.getItem(KUNCI_HIASAN));
  } catch {
    return 'ikut';
  }
}

let hiasanSaatIni: PilihanHiasan | null = null;
const pendengar = new Set<() => void>();

export const storeHiasan = {
  subscribe(fn: () => void) {
    pendengar.add(fn);
    return () => pendengar.delete(fn);
  },
  get(): PilihanHiasan {
    if (hiasanSaatIni === null) hiasanSaatIni = bacaHiasan();
    return hiasanSaatIni;
  },
  set(pilihan: PilihanHiasan) {
    hiasanSaatIni = pilihan;
    try {
      window.localStorage.setItem(KUNCI_HIASAN, pilihan);
    } catch {
      // Tidak bisa disimpan — berlaku untuk sesi ini saja.
    }
    pendengar.forEach((fn) => fn());
  },
};
