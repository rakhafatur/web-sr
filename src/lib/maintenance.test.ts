import { describe, it, expect } from 'vitest';
import { KUNCI_MAINTENANCE, sedangMaintenance, terkunciMaintenance } from './maintenance';

describe('sedangMaintenance', () => {
  it('tabel gagal / memuat / tanpa baris → tidak maintenance (jangan kunci semua orang)', () => {
    expect(sedangMaintenance(undefined)).toBe(false);
    expect(sedangMaintenance([])).toBe(false);
    expect(sedangMaintenance([{ kunci: 'admin.absensi', aktif: true }])).toBe(false);
  });

  it('mengikuti baris aplikasi.maintenance', () => {
    expect(sedangMaintenance([{ kunci: KUNCI_MAINTENANCE, aktif: true }])).toBe(true);
    expect(sedangMaintenance([{ kunci: KUNCI_MAINTENANCE, aktif: false }])).toBe(false);
  });
});

describe('terkunciMaintenance', () => {
  it('admin tidak pernah terkunci', () => {
    expect(terkunciMaintenance('admin', true)).toBe(false);
  });

  it('ladies & pengawas terkunci hanya saat maintenance', () => {
    expect(terkunciMaintenance('ladies', true)).toBe(true);
    expect(terkunciMaintenance('pengawas', true)).toBe(true);
    expect(terkunciMaintenance('ladies', false)).toBe(false);
  });
});
