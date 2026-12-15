import { describe, it, expect } from 'vitest';
import {
  bacaCacheMusim,
  cacheDariSaklar,
  dalamJadwal,
  faseMusim,
  musimAwal,
  normalkanHiasan,
  saklarEfektif,
  tahunBaruBerikut,
  tahunRecap,
} from './musim';

/** Tanggal lokal; bulan 1-12 supaya test mudah dibaca. */
const tgl = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

describe('dalamJadwal', () => {
  it('tema: 1 Des – 6 Jan', () => {
    expect(dalamJadwal('musim.tema', tgl(2026, 11, 30))).toBe(false);
    expect(dalamJadwal('musim.tema', tgl(2026, 12, 1))).toBe(true);
    expect(dalamJadwal('musim.tema', tgl(2026, 12, 31))).toBe(true);
    expect(dalamJadwal('musim.tema', tgl(2027, 1, 6))).toBe(true);
    expect(dalamJadwal('musim.tema', tgl(2027, 1, 7))).toBe(false);
  });

  it('recap: 15 Des – 31 Jan', () => {
    expect(dalamJadwal('musim.recap', tgl(2026, 12, 14))).toBe(false);
    expect(dalamJadwal('musim.recap', tgl(2026, 12, 15))).toBe(true);
    expect(dalamJadwal('musim.recap', tgl(2027, 1, 31))).toBe(true);
    expect(dalamJadwal('musim.recap', tgl(2027, 2, 1))).toBe(false);
  });
});

describe('saklarEfektif', () => {
  const desember = tgl(2026, 12, 15);
  const juli = tgl(2027, 7, 1);

  it('tabel gagal / masih memuat → mati, apa pun tanggalnya', () => {
    expect(saklarEfektif('musim.tema', undefined, desember)).toBe(false);
  });

  it('tanpa baris → ikut jadwal', () => {
    const saklar = [{ kunci: 'admin.absensi', aktif: false }];
    expect(saklarEfektif('musim.tema', saklar, desember)).toBe(true);
    expect(saklarEfektif('musim.tema', saklar, juli)).toBe(false);
  });

  it('baris admin menimpa jadwal, ke dua arah', () => {
    expect(saklarEfektif('musim.tema', [{ kunci: 'musim.tema', aktif: false }], desember)).toBe(false);
    expect(saklarEfektif('musim.recap', [{ kunci: 'musim.recap', aktif: true }], juli)).toBe(true);
  });

  it('baris kunci lain tidak memengaruhi', () => {
    expect(saklarEfektif('musim.recap', [{ kunci: 'musim.tema', aktif: false }], desember)).toBe(true);
  });
});

describe('faseMusim', () => {
  it('natal s.d. 26 Des (juga November), tahun baru sesudahnya', () => {
    expect(faseMusim(tgl(2026, 11, 20))).toBe('natal');
    expect(faseMusim(tgl(2026, 12, 1))).toBe('natal');
    expect(faseMusim(tgl(2026, 12, 26))).toBe('natal');
    expect(faseMusim(tgl(2026, 12, 27))).toBe('tahunbaru');
    expect(faseMusim(tgl(2027, 1, 3))).toBe('tahunbaru');
    expect(faseMusim(tgl(2027, 7, 1))).toBe('tahunbaru');
  });
});

describe('tahun', () => {
  it('tahun baru berikut: Desember → tahun depan, Januari → tahun ini', () => {
    expect(tahunBaruBerikut(tgl(2026, 12, 31))).toBe(2027);
    expect(tahunBaruBerikut(tgl(2027, 1, 1))).toBe(2027);
  });

  it('tahun recap: Desember → tahun ini, Januari → tahun lalu', () => {
    expect(tahunRecap(tgl(2026, 12, 15))).toBe(2026);
    expect(tahunRecap(tgl(2027, 1, 20))).toBe(2026);
  });
});

describe('normalkanHiasan', () => {
  it('nilai asing / kosong dianggap ikut admin', () => {
    expect(normalkanHiasan('mati')).toBe('mati');
    expect(normalkanHiasan('ikut')).toBe('ikut');
    expect(normalkanHiasan('lain')).toBe('ikut');
    expect(normalkanHiasan(null)).toBe('ikut');
  });
});

describe('cadangan dari cache perangkat (splash sebelum Supabase menjawab)', () => {
  const desember = tgl(2026, 12, 15);
  const februari = tgl(2027, 2, 1);

  it('tabel belum dimuat + ada cache → pakai cache', () => {
    expect(saklarEfektif('musim.tema', undefined, desember, 'nyala')).toBe(true);
    expect(saklarEfektif('musim.tema', undefined, desember, 'mati')).toBe(false);
  });

  it('cache "jadwal" tetap dihitung dengan tanggal hari ini', () => {
    expect(saklarEfektif('musim.tema', undefined, desember, 'jadwal')).toBe(true);
    expect(saklarEfektif('musim.tema', undefined, februari, 'jadwal')).toBe(false);
  });

  it('data Supabase selalu mengalahkan cache', () => {
    expect(saklarEfektif('musim.tema', [{ kunci: 'musim.tema', aktif: false }], desember, 'nyala')).toBe(false);
  });

  it('cache disimpan sebagai status saklar, bukan hasil akhir', () => {
    expect(cacheDariSaklar([{ kunci: 'musim.recap', aktif: false }])).toEqual({ tema: 'jadwal', recap: 'mati' });
    expect(cacheDariSaklar([{ kunci: 'musim.tema', aktif: true }])).toEqual({ tema: 'nyala', recap: 'jadwal' });
  });

  it('cache rusak / asing dianggap tidak ada', () => {
    expect(bacaCacheMusim(null)).toBeNull();
    expect(bacaCacheMusim('bukan json')).toBeNull();
    expect(bacaCacheMusim('{"tema":"ya","recap":"mati"}')).toBeNull();
    expect(bacaCacheMusim('{"tema":"nyala","recap":"jadwal"}')).toEqual({ tema: 'nyala', recap: 'jadwal' });
  });

  it('musimAwal: hanya mobile, hormati "matikan di HP ini", fase ikut tanggal', () => {
    const cache = { tema: 'jadwal', recap: 'jadwal' } as const;
    expect(musimAwal({ cache, hiasan: 'ikut', tgl: desember, mobile: true })).toBe('natal');
    expect(musimAwal({ cache, hiasan: 'ikut', tgl: tgl(2026, 12, 28), mobile: true })).toBe('tahunbaru');
    expect(musimAwal({ cache, hiasan: 'ikut', tgl: desember, mobile: false })).toBeNull();
    expect(musimAwal({ cache, hiasan: 'mati', tgl: desember, mobile: true })).toBeNull();
    expect(musimAwal({ cache: null, hiasan: 'ikut', tgl: desember, mobile: true })).toBeNull();
    expect(musimAwal({ cache, hiasan: 'ikut', tgl: februari, mobile: true })).toBeNull();
  });
});