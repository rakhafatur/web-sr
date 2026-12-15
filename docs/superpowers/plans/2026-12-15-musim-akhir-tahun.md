# Musim akhir tahun — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tema Natal/Tahun Baru + Recap tahunan di mobile, dikendalikan saklar admin global dengan jadwal bawaan.

**Architecture:** Logika tanggal & saklar sebagai fungsi murni di `src/lib/musim.ts` (+test). Saklar admin = baris `musim.tema` / `musim.recap` di tabel `pengaturan_menu` (dibaca via `usePengaturanMenu`). Pilihan user di localStorage (`sr-hiasan`). Hook `useMusim()` menggabungkan semuanya; `PemasangMusim` memasang `data-musim` di `<html>`; token di `styles/musim.css`. Recap = overlay layar penuh di `features/recap`, perhitungan murni di `utils/hitungRecap.ts` (+test).

**Tech Stack:** React 19, Vite, React Query, Supabase, framer-motion, vitest.

**Spec:** `docs/superpowers/specs/2026-12-15-musim-akhir-tahun-design.md`

## Global Constraints

- Mobile saja (`useMediaQuery({ maxWidth: 768 })`); desktop tidak berubah.
- Tidak ada hex literal di komponen; warna baru diberi nilai tema gelap & terang.
- `prefers-reduced-motion` → salju & kembang api tidak dirender.
- Select kolom eksplisit, tidak `select('*')`; untung dibaca dari kolom `untung`, outlet dari `vouchers.outlet`.
- Sebelum commit: `npx tsc -b`, `npm run lint`, `npm test` bersih; lalu commit + push.

---

### Task 1: `lib/musim.ts` — aturan saklar, jadwal, fase, tahun

**Files:** Create `src/lib/musim.ts`, `src/lib/musim.test.ts`; modify `src/layout/saringMenu.test.ts` (kunci `musim.*` tidak menyembunyikan menu).

**Produces:**
```ts
export type KunciMusim = 'musim.tema' | 'musim.recap';
export const KUNCI_MUSIM: Record<'tema' | 'recap', KunciMusim>;
export type FaseMusim = 'natal' | 'tahunbaru';
export type PilihanHiasan = 'ikut' | 'mati';
export const KUNCI_HIASAN = 'sr-hiasan';
export function dalamJadwal(kunci: KunciMusim, tgl: Date): boolean;
export function saklarEfektif(kunci: KunciMusim, saklar: { kunci: string; aktif: boolean }[] | undefined, tgl: Date): boolean; // undefined = gagal/memuat → false
export function faseMusim(tgl: Date): FaseMusim;          // Nov, atau Des 1–26 → natal
export function tahunBaruBerikut(tgl: Date): number;     // Des → y+1, lainnya y
export function tahunRecap(tgl: Date): number;           // Des → y, lainnya y-1
export function normalkanHiasan(v: string | null | undefined): PilihanHiasan;
export const storeHiasan: { subscribe; get(): PilihanHiasan; set(p: PilihanHiasan): void };
```
Test: batas 30 Nov/1 Des/6 Jan/7 Jan (tema), 14/15 Des/31 Jan/1 Feb (recap), baris menimpa jadwal (aktif & mati), undefined → false, fase 26 vs 27 Des & 3 Jan, tahun recap Des vs Jan, normalisasi.

### Task 2: Hook `useMusim` + `PemasangMusim` + token CSS

**Files:** Create `src/hooks/useMusim.ts`, `src/components/musim/PemasangMusim.tsx`, `src/styles/musim.css`; modify `src/App.tsx` (render `<PemasangMusim/>`), `src/main.tsx` (import css).

**Produces:**
```ts
export function useMusim(): {
  tema: FaseMusim | null;   // null = hiasan tidak tampil (admin mati / user mati / desktop)
  recap: boolean;           // kartu recap boleh tampil (mobile)
  adminTema: boolean; adminRecap: boolean; // saklar efektif admin
  hiasan: PilihanHiasan; setHiasan(p): void;
  hariIni: Date;
};
```
`PemasangMusim` set/unset `document.documentElement.dataset.musim`.

### Task 3: Hiasan — Salju, ucapan hero, kembang api

**Files:** Create `src/components/musim/Salju.tsx`, `KembangApi.tsx`, `musim-hiasan.css`; modify `SplashScreen.tsx`, `LoginPage.tsx` (mobile), `BerandaMobile.tsx` (`KartuHero`: salju + ucapan), `App.tsx` (KembangApi).

### Task 4: Pengaturan — pilihan user & saklar admin (mobile)

**Files:** Create `src/features/pengaturan/components/SaklarMusim.tsx`; modify `PengaturanPage.tsx` (mobile saja).

### Task 5: `hitungRecap` murni + test

**Files:** Create `src/features/recap/utils/hitungRecap.ts`, `hitungRecap.test.ts`.

**Produces:**
```ts
export type BarisVoucherLadies = { tanggal: string; jumlah_voucher: number | null; outlet: string | null };
export type BarisAbsensi = { tanggal: string; status: string | null };
export type RecapLadies = { totalPcs: number; bulanTerbaik: { bulan: number; pcs: number } | null; hariHadir: number; streakTerpanjang: number; hariFavorit: { hari: number; pcs: number } | null; outlet: string | null };
export function hitungRecapLadies(v: BarisVoucherLadies[], a: BarisAbsensi[]): RecapLadies;
export type BarisVoucherAdmin = { tanggal: string; jumlah_voucher: number | null; untung: number | null; ladies_id: string | null; outlet: string | null; nama_ladies: string | null };
export type RecapAdmin = { totalPcs: number; totalUntung: number; bulanTersibuk: {bulan:number;pcs:number}|null; topLadies: {nama:string;pcs:number}[]; outletTerlaris: {nama:string;pcs:number}|null; jumlahLadies: number };
export function hitungRecapAdmin(v: BarisVoucherAdmin[]): RecapAdmin;
```

### Task 6: Hook data recap + layar story + kartu di Home ketiga peran

**Files:** Create `src/features/recap/hooks/useRecapData.ts`, `src/features/recap/components/LayarRecap.tsx`, `KartuRecap.tsx`, `recap.css`; modify `HomePageMobile.tsx`, `HomeLadiesPage.tsx`, `HomePengawasPage.tsx`.

Query bertahap `.range(i, i+999)` sampai < 1000 baris. Verifikasi `vouchers.outlet` sebelum dipakai.
