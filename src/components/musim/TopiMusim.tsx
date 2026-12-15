import { useId } from 'react';
import type { FaseMusim } from '../../lib/musim';
import './musim-hiasan.css';

/**
 * Topi yang bertengger miring di kiri atas logo (TandaSR) selama musim:
 * topi Santa saat Natal, topi pesta saat Tahun Baru. Warna dari token
 * --topi-* di styles/musim.css.
 */
const TopiMusim = ({ fase }: { fase: FaseMusim }) => {
  const idPotong = useId();

  return (
    <svg className="topi-musim" viewBox="0 0 64 64" aria-hidden focusable="false">
      {fase === 'natal' ? (
        <>
          {/* Badan topi yang ujungnya terkulai ke kanan. */}
          <path className="topi-badan" d="M10 50 Q16 18 38 8 Q56 2 60 24 Q52 14 46 22 Q40 32 52 50 Z" />
          <path className="topi-bayang" d="M46 22 Q40 32 52 50 L44 50 Q36 34 46 22 Z" />
          <circle className="topi-hias" cx="59" cy="27" r="6" />
          <rect className="topi-hias" x="4" y="44" width="54" height="13" rx="6.5" />
        </>
      ) : (
        <>
          <defs>
            <clipPath id={idPotong}>
              <path d="M14 52 L32 6 L50 52 Z" />
            </clipPath>
          </defs>
          <path className="topi-badan" d="M14 52 L32 6 L50 52 Z" />
          {/* Garis-garis miring di badan topi. */}
          <g clipPath={`url(#${idPotong})`}>
            <path className="topi-hias" d="M0 30 L64 14 L64 20 L0 36 Z" />
            <path className="topi-hias" d="M0 46 L64 30 L64 36 L0 52 Z" />
          </g>
          <path className="topi-bayang" d="M32 6 L50 52 L40 52 Z" opacity="0.5" />
          <rect className="topi-hias" x="11" y="49" width="42" height="7" rx="3.5" />
          <circle className="topi-hias" cx="32" cy="6" r="5" />
          {/* Konfeti kecil. */}
          <circle className="topi-badan" cx="6" cy="22" r="2" />
          <circle className="topi-hias" cx="56" cy="10" r="2" />
          <circle className="topi-hias" cx="10" cy="8" r="1.6" />
        </>
      )}
    </svg>
  );
};

export default TopiMusim;
