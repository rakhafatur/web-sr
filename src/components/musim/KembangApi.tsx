import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useMusim } from '../../hooks/useMusim';
import { useLayarTerbuka } from '../../hooks/useMomenMasuk';
import './musim-hiasan.css';

const LAMA_MS = 2600;

/** 31 Des & 1 Jan saja. */
const hariKembangApi = (t: Date) =>
  (t.getMonth() === 11 && t.getDate() === 31) || (t.getMonth() === 0 && t.getDate() === 1);

const kunciHari = (t: Date) =>
  `sr-kembangapi-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

const sudahTampil = (kunci: string) => {
  try {
    return window.localStorage.getItem(kunci) === '1';
  } catch {
    return false;
  }
};

const tandai = (kunci: string) => {
  try {
    window.localStorage.setItem(kunci, '1');
  } catch {
    // Tidak tersimpan — paling buruk tampil lagi saat app dibuka ulang.
  }
};

// Tiga ledakan: posisi (persen layar), jeda, dan token warna.
const LEDAKAN = [
  { x: 28, y: 26, tunda: 0, warna: 'var(--brand-1)' },
  { x: 72, y: 20, tunda: 0.45, warna: 'var(--brand-2)' },
  { x: 50, y: 40, tunda: 0.9, warna: 'var(--brand-3)' },
];
const PERCIK = 14;

/**
 * Kembang api sekali per perangkat per tanggal (31 Des & 1 Jan) saat app
 * dibuka, menunggu splash/tirai terangkat. Tidak menangkap sentuhan.
 */
const KembangApi = () => {
  const { tema, hariIni } = useMusim();
  const terbuka = useLayarTerbuka();
  const kurangiGerak = useReducedMotion();
  const [main, setMain] = useState(false);

  const boleh = tema === 'tahunbaru' && hariKembangApi(hariIni) && !kurangiGerak;

  useEffect(() => {
    if (!boleh || !terbuka) return;
    const kunci = kunciHari(hariIni);
    if (sudahTampil(kunci)) return;
    tandai(kunci);
    setMain(true);
    const t = setTimeout(() => setMain(false), LAMA_MS);
    return () => clearTimeout(t);
  }, [boleh, terbuka, hariIni]);

  if (!main) return null;

  return createPortal(
    <div className="kembangapi" aria-hidden>
      {LEDAKAN.map((l, li) => (
        <span key={li} className="kembangapi-pusat" style={{ left: `${l.x}%`, top: `${l.y}%` }}>
          {Array.from({ length: PERCIK }, (_, i) => {
            const sudut = (i / PERCIK) * Math.PI * 2;
            const jarak = 70 + (i % 3) * 18;
            return (
              <motion.span
                key={i}
                className="kembangapi-percik"
                style={{ background: l.warna, color: l.warna }}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                animate={{
                  x: Math.cos(sudut) * jarak,
                  y: Math.sin(sudut) * jarak + 24,
                  opacity: [0, 1, 1, 0],
                  scale: [0.4, 1, 0.8, 0.5],
                }}
                transition={{ duration: 1.5, delay: l.tunda, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}
        </span>
      ))}
    </div>,
    document.body
  );
};

export default KembangApi;
