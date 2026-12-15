import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import Aurora from '../../../components/momen/Aurora';
import Salju from '../../../components/musim/Salju';
import Skeleton from '../../../components/Skeleton';
import AngkaNaik from '../../../components/beranda/AngkaNaik';
import { tahunBaruBerikut } from '../../../lib/musim';
import { useRecapAdmin, useRecapLadies } from '../hooks/useRecapData';
import type { RecapAdmin, RecapLadies } from '../utils/hitungRecap';
import '../../../components/momen/momen.css';
import './recap.css';

export type PeranRecap = 'ladies' | 'admin' | 'pengawas';

type Kartu = { kunci: string; kecil: string; besar: ReactNode; sub?: ReactNode };

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const namaBulan = (tahun: number, bulan: number) =>
  new Date(tahun, bulan, 1).toLocaleDateString('id-ID', { month: 'long' });
const rupiah = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;

const Angka = ({ nilai, satuan, format }: { nilai: number; satuan?: string; format?: (n: number) => string }) => (
  <>
    <AngkaNaik nilai={nilai} format={format} durasi={1.4} />
    {satuan && <span className="rc-satuan"> {satuan}</span>}
  </>
);

const pembuka = (nama: string, tahun: number): Kartu => ({
  kunci: 'pembuka',
  kecil: `Recap ${tahun}`,
  besar: <>Halo {nama},</>,
  sub: `ini ${tahun}-mu. Ketuk kanan untuk lanjut ✨`,
});

const penutup = (hariIni: Date): Kartu => ({
  kunci: 'penutup',
  kecil: 'Sampai jumpa di tahun depan',
  besar: <>Selamat Natal & Tahun Baru {tahunBaruBerikut(hariIni)}</>,
  sub: 'Terima kasih untuk kerja kerasnya tahun ini. 🎄✨',
});

function kartuLadies(r: RecapLadies, tahun: number): Kartu[] {
  const k: Kartu[] = [];
  if (r.totalPcs > 0)
    k.push({
      kunci: 'total',
      kecil: `Sepanjang ${tahun} kamu mengumpulkan`,
      besar: <Angka nilai={r.totalPcs} satuan="voucher" />,
    });
  if (r.bulanTerbaik)
    k.push({
      kunci: 'bulan',
      kecil: 'Bulan terbaikmu',
      besar: namaBulan(tahun, r.bulanTerbaik.bulan),
      sub: `${r.bulanTerbaik.pcs.toLocaleString('id-ID')} voucher dalam sebulan`,
    });
  if (r.hariHadir > 0)
    k.push({
      kunci: 'hadir',
      kecil: 'Kamu hadir selama',
      besar: <Angka nilai={r.hariHadir} satuan="hari" />,
      sub: r.streakTerpanjang > 1 ? `Paling rajin: ${r.streakTerpanjang} hari berturut-turut tanpa bolos` : undefined,
    });
  if (r.hariFavorit)
    k.push({
      kunci: 'hari',
      kecil: 'Hari paling ramai buatmu',
      besar: HARI[r.hariFavorit.hari],
      sub: `${r.hariFavorit.pcs.toLocaleString('id-ID')} voucher di hari ${HARI[r.hariFavorit.hari]} sepanjang tahun`,
    });
  if (r.outlet)
    k.push({ kunci: 'outlet', kecil: 'Rumah keduamu tahun ini', besar: r.outlet });
  return k;
}

function kartuAdmin(r: RecapAdmin, tahun: number): Kartu[] {
  const k: Kartu[] = [];
  if (r.totalPcs > 0)
    k.push({
      kunci: 'total',
      kecil: `Total voucher SR Agency ${tahun}`,
      besar: <Angka nilai={r.totalPcs} satuan="pcs" />,
      sub: (
        <>
          Untung <strong>{rupiah(r.totalUntung)}</strong>
        </>
      ),
    });
  if (r.bulanTersibuk)
    k.push({
      kunci: 'bulan',
      kecil: 'Bulan tersibuk',
      besar: namaBulan(tahun, r.bulanTersibuk.bulan),
      sub: `${r.bulanTersibuk.pcs.toLocaleString('id-ID')} voucher dalam sebulan`,
    });
  if (r.topLadies.length > 0)
    k.push({
      kunci: 'top',
      kecil: 'Bintang tahun ini',
      besar: (
        <ol className="rc-top">
          {r.topLadies.map((l, i) => (
            <li key={l.nama + i}>
              <span className="rc-top-no">{i + 1}</span>
              <span className="rc-top-nama">{l.nama}</span>
              <span className="rc-top-pcs">{l.pcs.toLocaleString('id-ID')} pcs</span>
            </li>
          ))}
        </ol>
      ),
    });
  if (r.outletTerlaris)
    k.push({
      kunci: 'outlet',
      kecil: 'Outlet terlaris',
      besar: r.outletTerlaris.nama,
      sub: `${r.outletTerlaris.pcs.toLocaleString('id-ID')} voucher`,
    });
  if (r.jumlahLadies > 0)
    k.push({
      kunci: 'ladies',
      kecil: 'Ladies yang bertransaksi',
      besar: <Angka nilai={r.jumlahLadies} satuan="ladies" />,
    });
  return k;
}

type Props = {
  peran: PeranRecap;
  nama: string;
  ladiesId?: string | null;
  tahun: number;
  hariIni: Date;
  onTutup: () => void;
};

/**
 * Recap tahunan bergaya story, layar penuh (mobile). Ketuk sisi kanan untuk
 * maju, kiri untuk mundur; tanpa maju otomatis. Kartu yang datanya kosong
 * dilewati; kalau data gagal dimuat (toast dari queryClient), tinggal
 * pembuka & penutup.
 */
const LayarRecap = ({ peran, nama, ladiesId, tahun, hariIni, onTutup }: Props) => {
  const ladies = useRecapLadies(ladiesId, tahun, peran === 'ladies');
  const admin = useRecapAdmin(tahun, peran === 'admin');
  const [indeks, setIndeks] = useState(0);
  const [arah, setArah] = useState(1);

  const memuat = (peran === 'ladies' && ladies.isLoading) || (peran === 'admin' && admin.isLoading);

  const isi =
    peran === 'ladies' && ladies.data
      ? kartuLadies(ladies.data, tahun)
      : peran === 'admin' && admin.data
        ? kartuAdmin(admin.data, tahun)
        : [];
  const kartu = [pembuka(nama, tahun), ...isi, penutup(hariIni)];
  const terakhir = indeks >= kartu.length - 1;

  const maju = () => {
    if (terakhir) return onTutup();
    setArah(1);
    setIndeks((i) => i + 1);
  };
  const mundur = () => {
    setArah(-1);
    setIndeks((i) => Math.max(0, i - 1));
  };

  // Kunci gulir halaman di belakang, dan dukung Escape / panah.
  useEffect(() => {
    const semula = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = semula;
    };
  }, []);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup();
      else if (e.key === 'ArrowRight') maju();
      else if (e.key === 'ArrowLeft') mundur();
    };
    document.addEventListener('keydown', tombol);
    return () => document.removeEventListener('keydown', tombol);
  });

  const ketuk = (e: MouseEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    if (e.clientX - left < width / 3) mundur();
    else maju();
  };

  const sekarang = kartu[Math.min(indeks, kartu.length - 1)];

  return createPortal(
    <div className="rc" role="dialog" aria-modal="true" aria-label={`Recap ${tahun}`}>
      <Aurora varian="penuh" />
      <Salju />

      <div className="rc-atas">
        <div className="rc-progres" aria-hidden>
          {kartu.map((k, i) => (
            <span key={k.kunci} className={`rc-progres-ruas${i <= indeks ? ' is-isi' : ''}`} />
          ))}
        </div>
        <button type="button" className="rc-tutup" onClick={onTutup} aria-label="Tutup recap">
          <FiX />
        </button>
      </div>

      {memuat ? (
        <div className="rc-isi" role="status" aria-label="Menyiapkan recap">
          <Skeleton width="45%" height={18} />
          <Skeleton width="80%" height={56} style={{ marginTop: 16 }} />
          <Skeleton width="60%" height={18} style={{ marginTop: 16 }} />
        </div>
      ) : (
        <div className="rc-ketuk" onClick={ketuk}>
          <AnimatePresence mode="wait" custom={arah} initial={false}>
            <motion.div
              key={sekarang.kunci}
              className="rc-isi"
              custom={arah}
              initial={{ opacity: 0, x: arah * 40, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: arah * -40, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              aria-live="polite"
            >
              <div className="rc-kecil">{sekarang.kecil}</div>
              <div className="rc-besar">{sekarang.besar}</div>
              {sekarang.sub && <div className="rc-sub">{sekarang.sub}</div>}
            </motion.div>
          </AnimatePresence>

          <div className="rc-petunjuk" aria-hidden>
            {indeks + 1} / {kartu.length}
          </div>
        </div>
      )}

      {/* Tombol nyata untuk pembaca layar & keyboard; ketukan layar untuk jari. */}
      <div className="visually-hidden">
        <button type="button" onClick={mundur} disabled={indeks === 0}>
          Sebelumnya
        </button>
        <button type="button" onClick={maju}>
          {terakhir ? 'Selesai' : 'Berikutnya'}
        </button>
      </div>
    </div>,
    document.body
  );
};

export default LayarRecap;
