import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import { FiArrowRight, FiGift } from 'react-icons/fi';
import { anakMuncul } from '../../../components/momen/gerak';
import { useMusim } from '../../../hooks/useMusim';
import { tahunRecap } from '../../../lib/musim';
import type { PeranRecap } from './LayarRecap';
import './recap.css';

// Layar recap baru diunduh saat dibuka — tidak membebani Home di luar musim.
const LayarRecap = lazy(() => import('./LayarRecap'));

type Props = { peran: PeranRecap; nama: string; ladiesId?: string | null };

/**
 * Ajakan membuka Recap tahunan di Home mobile. Tampil selama saklar recap
 * admin menyala (lihat lib/musim.ts) dan hiasan tidak dimatikan di HP ini.
 * Pengawas mendapat versi ucapan saja.
 */
const KartuRecap = ({ peran, nama, ladiesId }: Props) => {
  const { recap, hariIni } = useMusim();
  const [buka, setBuka] = useState(false);
  if (!recap) return null;

  const tahun = tahunRecap(hariIni);
  const judul = peran === 'pengawas' ? 'Ada ucapan untukmu ✨' : `Recap ${tahun} kamu sudah siap ✨`;
  const sub =
    peran === 'pengawas'
      ? 'Natal & Tahun Baru dari SR Agency'
      : peran === 'admin'
        ? 'Setahun SR Agency dalam beberapa kartu'
        : 'Lihat perjalananmu setahun ini';

  return (
    <>
      <motion.button
        type="button"
        className="rc-ajak"
        variants={anakMuncul}
        whileTap={{ scale: 0.97 }}
        onClick={() => setBuka(true)}
      >
        <span className="rc-ajak-ikon" aria-hidden>
          <FiGift />
        </span>
        <span className="rc-ajak-teks">
          <span className="rc-ajak-judul">{judul}</span>
          <span className="rc-ajak-sub">{sub}</span>
        </span>
        <FiArrowRight className="rc-ajak-panah" aria-hidden />
      </motion.button>

      {buka && (
        <Suspense fallback={null}>
          <LayarRecap
            peran={peran}
            nama={nama}
            ladiesId={ladiesId}
            tahun={tahun}
            hariIni={hariIni}
            onTutup={() => setBuka(false)}
          />
        </Suspense>
      )}
    </>
  );
};

export default KartuRecap;
