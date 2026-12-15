import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabaseClient';
import {
  hitungRecapAdmin,
  hitungRecapLadies,
  type BarisAbsensi,
  type BarisVoucherAdmin,
  type BarisVoucherLadies,
} from '../utils/hitungRecap';

const PER_HALAMAN = 1000;

type Halaman<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

/**
 * Ambil semua baris, bertahap per 1000 — Supabase memotong hasil di 1000
 * baris, dan voucher setahun sudah melewatinya. `buat(dari, sampai)` harus
 * mengembalikan query yang diurutkan stabil (tanggal + id).
 */
async function ambilSemua<T>(buat: (dari: number, sampai: number) => Halaman<T>): Promise<T[]> {
  const semua: T[] = [];
  for (let dari = 0; ; dari += PER_HALAMAN) {
    const { data, error } = await buat(dari, dari + PER_HALAMAN - 1);
    if (error) throw error;
    const isi = data ?? [];
    semua.push(...isi);
    if (isi.length < PER_HALAMAN) return semua;
  }
}

const rentang = (tahun: number) => ({ awal: `${tahun}-01-01`, akhir: `${tahun}-12-31` });

/** Recap satu ladies. Hanya jalan saat layar recap dibuka (`aktif`). */
export function useRecapLadies(ladiesId: string | null | undefined, tahun: number, aktif: boolean) {
  return useQuery({
    queryKey: ['recap', 'ladies', ladiesId, tahun],
    queryFn: async () => {
      const { awal, akhir } = rentang(tahun);
      const [vouchers, absensi] = await Promise.all([
        ambilSemua<BarisVoucherLadies>((dari, sampai) =>
          supabase
            .from('vouchers')
            .select('tanggal, jumlah_voucher, outlet')
            .eq('ladies_id', ladiesId as string)
            .gte('tanggal', awal)
            .lte('tanggal', akhir)
            .order('tanggal')
            .order('id')
            .range(dari, sampai)
        ),
        ambilSemua<BarisAbsensi>((dari, sampai) =>
          supabase
            .from('absensi')
            .select('tanggal, status')
            .eq('ladies_id', ladiesId as string)
            .gte('tanggal', awal)
            .lte('tanggal', akhir)
            .order('tanggal')
            .order('id')
            .range(dari, sampai)
        ),
      ]);
      return hitungRecapLadies(vouchers, absensi);
    },
    enabled: aktif && !!ladiesId,
    staleTime: 5 * 60_000,
    meta: { errorLabel: `recap ${tahun}` },
  });
}

type BarisAdminMentah = Omit<BarisVoucherAdmin, 'nama_ladies'> & {
  ladies: { nama_ladies: string | null } | { nama_ladies: string | null }[] | null;
};

/** Recap seluruh agency (admin). Hanya jalan saat layar recap dibuka. */
export function useRecapAdmin(tahun: number, aktif: boolean) {
  return useQuery({
    queryKey: ['recap', 'admin', tahun],
    queryFn: async () => {
      const { awal, akhir } = rentang(tahun);
      const mentah = await ambilSemua<BarisAdminMentah>((dari, sampai) =>
        supabase
          .from('vouchers')
          .select('tanggal, jumlah_voucher, untung, ladies_id, outlet, ladies ( nama_ladies )')
          .gte('tanggal', awal)
          .lte('tanggal', akhir)
          .order('tanggal')
          .order('id')
          .range(dari, sampai)
          .returns<BarisAdminMentah[]>()
      );
      return hitungRecapAdmin(
        mentah.map(({ ladies, ...b }) => ({
          ...b,
          nama_ladies: (Array.isArray(ladies) ? ladies[0]?.nama_ladies : ladies?.nama_ladies) ?? null,
        }))
      );
    },
    enabled: aktif,
    staleTime: 5 * 60_000,
    meta: { errorLabel: `recap ${tahun}` },
  });
}
