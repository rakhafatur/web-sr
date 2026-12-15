import type { CSSProperties } from 'react';
import logo from '../../assets/logosr-blue.png';
import TopiMusim from '../musim/TopiMusim';
import { useMusim } from '../../hooks/useMusim';
import './momen.css';

type Props = {
  /** Diameter lingkaran dalam px. */
  ukuran?: number;
  /** Di atas bidang gradien (tirai): lingkaran putih supaya logo biru terbaca. */
  diAtasGradien?: boolean;
};

/**
 * Tanda brand: logo SR di dalam lingkaran kaca dengan cincin gradien yang
 * berputar pelan. Dipakai splash, login, daftar, dan tirai masuk supaya
 * keempatnya terasa satu rangkaian.
 *
 * Selama musim akhir tahun (lib/musim.ts), bentuk logo yang sama diwarnai
 * gradien musim lewat CSS mask (bukan filter warna) dan diberi topi.
 */
const TandaSR = ({ ukuran = 96, diAtasGradien = false }: Props) => {
  const { tema } = useMusim();

  return (
    <span
      className={`tanda-sr${diAtasGradien ? ' tanda-sr--terang' : ''}`}
      style={{ width: ukuran, height: ukuran }}
      aria-hidden
    >
      <span className="tanda-sr-cincin" />
      <span className="tanda-sr-isi">
        {tema ? (
          <span className="tanda-sr-warna" style={{ '--logo-sr': `url(${logo})` } as CSSProperties} />
        ) : (
          // Gambar aslinya punya banyak ruang kosong di tepi, jadi diperbesar.
          <img src={logo} alt="" draggable={false} />
        )}
      </span>
      {tema && <TopiMusim fase={tema} />}
    </span>
  );
};

export default TandaSR;
