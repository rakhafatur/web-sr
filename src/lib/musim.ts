/**
 * Musim akhir tahun — tema Natal/Tahun Baru & Recap tahunan (mobile saja).
 *
 * Saklar admin berlaku untuk semua pengguna, disimpan sebagai baris
 * `musim.tema` / `musim.recap` di tabel `pengaturan_menu` (kunci asing bagi
 * saringMenu, jadi tidak memengaruhi menu). Aturannya:
 *  - tabel gagal dimuat / masih memuat → mati (hiasan yang tidak muncul
 *    tidak merugikan siapa pun);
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

/** Saklar yang berlaku. `saklar` undefined = tabel belum/gagal dimuat. */
export function saklarEfektif(
  kunci: KunciMusim,
  saklar: readonly { kunci: string; aktif: boolean }[] | undefined,
  tgl: Date
): boolean {
  if (!saklar) return false;
  const baris = saklar.find((s) => s.kunci === kunci);
  return baris ? baris.aktif : dalamJadwal(kunci, tgl);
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
