/**
 * Mode maintenance — admin menutup aplikasi untuk ladies & pengawas.
 *
 * Disimpan sebagai baris `aplikasi.maintenance` di tabel `pengaturan_menu`
 * (kunci asing bagi saringMenu). Tanpa baris atau tabel gagal dimuat =
 * TIDAK maintenance: gangguan jaringan tidak boleh mengunci semua orang.
 *
 * Ini penghalang tampilan, bukan keamanan: peran dibaca dari localStorage
 * dan RLS masih terbuka (lihat CLAUDE.md, bagian Keamanan).
 */
import type { Peran } from '../layout/peran';

export const KUNCI_MAINTENANCE = 'aplikasi.maintenance';

/** Seberapa sering perangkat non-admin mengecek ulang status maintenance. */
export const INTERVAL_CEK_MAINTENANCE_MS = 60_000;

export function sedangMaintenance(saklar: readonly { kunci: string; aktif: boolean }[] | undefined): boolean {
  return !!saklar?.find((s) => s.kunci === KUNCI_MAINTENANCE)?.aktif;
}

/** Admin selalu bisa masuk; peran lain terkunci selama maintenance. */
export function terkunciMaintenance(peran: Peran, maintenance: boolean): boolean {
  return maintenance && peran !== 'admin';
}
