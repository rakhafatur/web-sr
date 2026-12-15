import { useReducedMotion } from 'framer-motion';
import { useMusim } from '../../hooks/useMusim';
import './musim-hiasan.css';

/** Posisi, ukuran, & tempo tiap butir — deterministik dari indeks supaya
    render tetap murni dan tidak berubah tiap render ulang. */
const BUTIR = Array.from({ length: 22 }, (_, i) => ({
  kiri: (i * 37) % 100,
  ukuran: 3 + ((i * 7) % 4),
  durasi: 7 + ((i * 13) % 7),
  tunda: -((i * 1.7) % 9),
  goyang: 2.5 + ((i * 5) % 3),
}));

/**
 * Salju tipis (musim Natal) / serpih emas (Tahun Baru). Mengisi induknya
 * (induk harus ber-position), tidak menangkap sentuhan, dan tidak dirender
 * kalau hiasan musim mati atau user meminta gerak dikurangi.
 */
const Salju = ({ varian = 'latar' }: { varian?: 'latar' | 'hero' }) => {
  const { tema } = useMusim();
  const kurangiGerak = useReducedMotion();
  if (!tema || kurangiGerak) return null;

  const butir = varian === 'hero' ? BUTIR.slice(0, 12) : BUTIR;

  return (
    <span className={`salju salju--${varian}`} aria-hidden>
      {butir.map((b, i) => (
        <span
          key={i}
          className="salju-kolom"
          style={{ left: `${b.kiri}%`, animationDuration: `${b.durasi}s`, animationDelay: `${b.tunda}s` }}
        >
          <span
            className="salju-butir"
            style={{ width: b.ukuran, height: b.ukuran, animationDuration: `${b.goyang}s` }}
          />
        </span>
      ))}
    </span>
  );
};

export default Salju;
