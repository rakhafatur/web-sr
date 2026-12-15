import { describe, it, expect } from 'vitest';
import { hitungRecapAdmin, hitungRecapLadies, type BarisVoucherAdmin } from './hitungRecap';

const v = (tanggal: string, pcs: number | null, outlet: string | null = 'Alpha') => ({
  tanggal,
  jumlah_voucher: pcs,
  outlet,
});
const hadir = (tanggal: string, status = 'KERJA') => ({ tanggal, status });

describe('hitungRecapLadies', () => {
  it('data kosong → semua nol / null', () => {
    expect(hitungRecapLadies([], [])).toEqual({
      totalPcs: 0,
      bulanTerbaik: null,
      hariHadir: 0,
      streakTerpanjang: 0,
      hariFavorit: null,
      outlet: null,
    });
  });

  it('total pcs dari kolom jumlah_voucher, null dihitung 0', () => {
    expect(hitungRecapLadies([v('2026-01-02', 3), v('2026-02-02', null), v('2026-02-03', 2)], []).totalPcs).toBe(5);
  });

  it('bulan terbaik = pcs terbanyak; seri → bulan lebih awal', () => {
    const r = hitungRecapLadies([v('2026-03-01', 4), v('2026-07-01', 4), v('2026-05-01', 1)], []);
    expect(r.bulanTerbaik).toEqual({ bulan: 2, pcs: 4 });
  });

  it('hari favorit = hari dalam seminggu dengan pcs terbanyak', () => {
    // 2026-12-14 Senin, 2026-12-21 Senin, 2026-12-19 Sabtu
    const r = hitungRecapLadies([v('2026-12-14', 2), v('2026-12-21', 2), v('2026-12-19', 3)], []);
    expect(r.hariFavorit).toEqual({ hari: 1, pcs: 4 });
  });

  it('outlet = yang paling sering muncul, null/kosong diabaikan', () => {
    const r = hitungRecapLadies([v('2026-01-01', 1, 'Beta'), v('2026-01-02', 1, 'Alpha'), v('2026-01-03', 1, 'Beta'), v('2026-01-04', 1, null), v('2026-01-05', 1, '')], []);
    expect(r.outlet).toBe('Beta');
  });

  it('hadir: status kerja/masuk/hadir tanpa peduli huruf, tanggal ganda dihitung sekali', () => {
    const r = hitungRecapLadies([], [
      hadir('2026-01-01'),
      hadir('2026-01-01'),
      hadir('2026-01-02', 'masuk'),
      hadir('2026-01-03', 'Hadir'),
      hadir('2026-01-04', 'OFF'),
      hadir('2026-01-05', 'SAKIT'),
    ]);
    expect(r.hariHadir).toBe(3);
  });

  it('streak terpanjang menembus pergantian bulan, putus kalau ada hari bolong', () => {
    const r = hitungRecapLadies([], [
      hadir('2026-01-30'),
      hadir('2026-01-31'),
      hadir('2026-02-01'),
      hadir('2026-02-02'),
      hadir('2026-02-04'),
      hadir('2026-02-05'),
    ]);
    expect(r.streakTerpanjang).toBe(4);
  });

  it('tanggal bertipe timestamp tetap dibaca per hari', () => {
    const r = hitungRecapLadies([v('2026-04-01T22:00:00', 2)], [hadir('2026-04-01T08:00:00')]);
    expect(r.bulanTerbaik).toEqual({ bulan: 3, pcs: 2 });
    expect(r.hariHadir).toBe(1);
  });
});

const a = (
  tanggal: string,
  pcs: number,
  untung: number | null,
  ladies_id: string,
  nama_ladies: string | null,
  outlet: string | null = 'Alpha'
): BarisVoucherAdmin => ({ tanggal, jumlah_voucher: pcs, untung, ladies_id, nama_ladies, outlet });

describe('hitungRecapAdmin', () => {
  it('data kosong', () => {
    expect(hitungRecapAdmin([])).toEqual({
      totalPcs: 0,
      totalUntung: 0,
      bulanTersibuk: null,
      topLadies: [],
      outletTerlaris: null,
      jumlahLadies: 0,
    });
  });

  it('untung dijumlah dari kolom untung (tidak dihitung ulang dari pcs)', () => {
    const r = hitungRecapAdmin([a('2026-01-01', 2, 70000, 'l1', 'Ana'), a('2026-01-02', 1, null, 'l1', 'Ana'), a('2026-01-03', 1, 12345, 'l2', 'Bea')]);
    expect(r.totalUntung).toBe(82345);
    expect(r.totalPcs).toBe(4);
  });

  it('top 3 ladies per pcs, digabung per ladies_id', () => {
    const r = hitungRecapAdmin([
      a('2026-01-01', 5, 0, 'l1', 'Ana'),
      a('2026-02-01', 5, 0, 'l1', 'Ana'),
      a('2026-01-01', 7, 0, 'l2', 'Bea'),
      a('2026-01-01', 3, 0, 'l3', 'Cia'),
      a('2026-01-01', 1, 0, 'l4', null),
    ]);
    expect(r.topLadies).toEqual([
      { nama: 'Ana', pcs: 10 },
      { nama: 'Bea', pcs: 7 },
      { nama: 'Cia', pcs: 3 },
    ]);
    expect(r.jumlahLadies).toBe(4);
  });

  it('outlet terlaris per pcs dari kolom outlet transaksi; bulan tersibuk', () => {
    const r = hitungRecapAdmin([
      a('2026-06-01', 2, 0, 'l1', 'Ana', 'Alpha'),
      a('2026-06-02', 2, 0, 'l1', 'Ana', 'Alpha'),
      a('2026-08-01', 3, 0, 'l2', 'Bea', 'Beta'),
    ]);
    expect(r.outletTerlaris).toEqual({ nama: 'Alpha', pcs: 4 });
    expect(r.bulanTersibuk).toEqual({ bulan: 5, pcs: 4 });
  });
});
